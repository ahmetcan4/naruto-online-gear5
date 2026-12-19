const express=require('express');
const Database=require('better-sqlite3');
const bcrypt=require('bcryptjs');
const helmet=require('helmet');
const rateLimit=require('express-rate-limit');
const crypto=require('crypto');
const path=require('path');
const app=express();
const db=new Database(path.join(__dirname,'gear5.db'));
db.pragma('journal_mode = WAL');
db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,username TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,display_name TEXT NOT NULL,level INTEGER DEFAULT 1,xp INTEGER DEFAULT 0,coins INTEGER DEFAULT 2500,gems INTEGER DEFAULT 75,energy INTEGER DEFAULT 20,title TEXT DEFAULT 'Shadow Initiate',guild TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS players(user_id INTEGER PRIMARY KEY,roster TEXT DEFAULT '[]',formation TEXT DEFAULT '[]',inventory TEXT DEFAULT '{}',missions TEXT DEFAULT '{}',equipment TEXT DEFAULT '{}');
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS guilds(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT UNIQUE NOT NULL,leader_id INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS friends(id INTEGER PRIMARY KEY AUTOINCREMENT,requester_id INTEGER NOT NULL,target_id INTEGER NOT NULL,status TEXT DEFAULT 'pending',UNIQUE(requester_id,target_id));`);
const CHARACTERS=[
{id:'kairo',name:'Kairo Kagemori',rarity:'SSR',role:'Striker',element:'Void',hp:1180,atk:186,def:104,spd:142,skill:'Moon Sever',ult:'Eclipse Cataclysm',passive:'Void Edge'},
{id:'hana',name:'Hana Shirokaze',rarity:'SSR',role:'Healer',element:'Wind',hp:1060,atk:128,def:118,spd:136,skill:'Breeze Mend',ult:'Serene Tempest',passive:'Gale Grace'},
{id:'ren',name:'Ren Akabane',rarity:'SSR',role:'Tank',element:'Fire',hp:1420,atk:142,def:176,spd:108,skill:'Crimson Guard',ult:'Inferno Dominion',passive:'Undying Flame'},
{id:'yumi',name:'Yumi Tsukiyo',rarity:'SR',role:'Support',element:'Light',hp:960,atk:116,def:122,spd:130,skill:'Aurora Pulse',ult:'Dawn Communion',passive:'Sacred Link'},
{id:'toran',name:'Toran Gekko',rarity:'SR',role:'Striker',element:'Lightning',hp:1040,atk:172,def:96,spd:154,skill:'Thunder Fang',ult:'Storm Barrage',passive:'Volt Instinct'},
{id:'sora',name:'Sora Mizuhara',rarity:'SR',role:'Mage',element:'Water',hp:980,atk:168,def:102,spd:126,skill:'Tidal Lance',ult:'Abyssal Surge',passive:'Flow Current'},
{id:'jin',name:'Jin Raikiri',rarity:'R',role:'Striker',element:'Lightning',hp:920,atk:148,def:88,spd:138,skill:'Spark Slash',ult:'Skybreaker',passive:'Charged Step'},
{id:'mei',name:'Mei Kuroha',rarity:'R',role:'Assassin',element:'Shadow',hp:870,atk:156,def:82,spd:160,skill:'Night Step',ult:'Silent Parade',passive:'Ambush'},
{id:'daichi',name:'Daichi Iwagami',rarity:'R',role:'Tank',element:'Earth',hp:1280,atk:112,def:158,spd:82,skill:'Stonewall',ult:'Mountain Fall',passive:'Granite'},
{id:'akari',name:'Akari Hoshino',rarity:'SR',role:'Mage',element:'Fire',hp:940,atk:174,def:96,spd:120,skill:'Comet Arc',ult:'Nova Blossom',passive:'Heat Spark'},
{id:'nami',name:'Nami Kagetsu',rarity:'R',role:'Support',element:'Water',hp:900,atk:110,def:112,spd:112,skill:'Mist Veil',ult:'Ocean Chorus',passive:'Dampening Tide'},
{id:'riku',name:'Riku Tenryu',rarity:'R',role:'Striker',element:'Wind',hp:1000,atk:144,def:100,spd:144,skill:'Cyclone Cut',ult:'Dragon Gale',passive:'Tailwind'}];
const MISSIONS=[
{id:'m1',chapter:1,title:'Whispering Bamboo',enemy:'Grovefang',level:1,reward:{coins:180,xp:90},hp:900,atk:55},
{id:'m2',chapter:1,title:'Ashen Outpost',enemy:'Cinder Ronin',level:3,reward:{coins:260,xp:130},hp:1250,atk:76},
{id:'m3',chapter:2,title:'Mists of Kura',enemy:'Void Mimic',level:5,reward:{coins:360,xp:180},hp:1650,atk:96},
{id:'m4',chapter:3,title:'Throne of Storms',enemy:'Raijin Oni',level:8,reward:{coins:600,xp:280},hp:2400,atk:125}];
app.use(helmet({contentSecurityPolicy:false}));
app.use(express.json({limit:'100kb'}));
app.use(rateLimit({windowMs:60000,max:300,standardHeaders:true,legacyHeaders:false}));
function auth(req,res,next){const token=(req.headers.authorization||'').replace(/^Bearer\s+/,'');const row=token&&db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?').get(token);if(!row)return res.status(401).json({error:'Authentication required'});req.user=row;req.token=token;next()}
function playerRow(id){const r=db.prepare('SELECT * FROM players WHERE user_id=?').get(id);return{roster:JSON.parse(r.roster),formation:JSON.parse(r.formation),inventory:JSON.parse(r.inventory),missions:JSON.parse(r.missions),equipment:JSON.parse(r.equipment)}}
function cleanUser(u){return{id:u.id,username:u.username,displayName:u.display_name,level:u.level,xp:u.xp,coins:u.coins,gems:u.gems,energy:u.energy,title:u.title,guild:u.guild,...playerRow(u.id)}}
app.post('/api/auth/register',(req,res)=>{
 const username=String(req.body.username||'').trim().toLowerCase(),password=String(req.body.password||''),displayName=String(req.body.displayName||'').trim();
 if(!/^[a-z0-9_.-]{3,20}$/.test(username))return res.status(400).json({error:'Username must be 3-20 characters'});
 if(password.length<6)return res.status(400).json({error:'Password must be at least 6 characters'});
 if(!displayName||displayName.length>24)return res.status(400).json({error:'Choose a valid shinobi name'});
 if(db.prepare('SELECT id FROM users WHERE username=?').get(username))return res.status(409).json({error:'Username already exists'});
 const info=db.prepare('INSERT INTO users(username,password_hash,display_name) VALUES(?,?,?)').run(username,bcrypt.hashSync(password,10),displayName),starter=['kairo','hana','ren','jin','nami'];
 db.prepare('INSERT INTO players(user_id,roster,formation,inventory,missions,equipment) VALUES(?,?,?,?,?,?)').run(info.lastInsertRowid,JSON.stringify(starter),JSON.stringify(starter),JSON.stringify({scroll:3,chakra:5}),JSON.stringify({}),JSON.stringify({}));
 const token=crypto.randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions(token,user_id) VALUES(?,?)').run(token,info.lastInsertRowid);
 res.status(201).json({token,user:cleanUser(db.prepare('SELECT * FROM users WHERE id=?').get(info.lastInsertRowid))});
});
app.post('/api/auth/login',(req,res)=>{const u=db.prepare('SELECT * FROM users WHERE username=?').get(String(req.body.username||'').trim().toLowerCase());if(!u||!bcrypt.compareSync(String(req.body.password||''),u.password_hash))return res.status(401).json({error:'Invalid username or password'});const token=crypto.randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions(token,user_id) VALUES(?,?)').run(token,u.id);res.json({token,user:cleanUser(u)})});
app.post('/api/auth/logout',auth,(req,res)=>{db.prepare('DELETE FROM sessions WHERE token=?').run(req.token);res.json({ok:true})});
app.get('/api/me',auth,(req,res)=>res.json(cleanUser(req.user)));
app.get('/api/characters',(req,res)=>res.json(CHARACTERS));
app.get('/api/missions',auth,(req,res)=>res.json(MISSIONS));
app.post('/api/formation',auth,(req,res)=>{const ids=Array.isArray(req.body.formation)?req.body.formation:[],owned=playerRow(req.user.id).roster;if(!ids.length||ids.length>5||new Set(ids).size!==ids.length||ids.some(id=>!owned.includes(id)))return res.status(400).json({error:'Formation must contain 1-5 owned, unique characters'});db.prepare('UPDATE players SET formation=? WHERE user_id=?').run(JSON.stringify(ids),req.user.id);res.json({formation:ids})});
const battles=new Map();
function battleView(b){return{id:b.id,mode:b.mode,enemy:b.enemy,heroes:b.heroes,turn:b.turn,round:b.round,log:b.log.slice(-12),status:b.status,reward:b.reward||null}}
app.post('/api/battle/start',auth,(req,res)=>{const mode=String(req.body.mode||'mission');let enemy,mission=null;if(mode==='mission'){mission=MISSIONS.find(m=>m.id===req.body.missionId);if(!mission)return res.status(400).json({error:'Unknown mission'});enemy={name:mission.enemy,hp:mission.hp,atk:mission.atk}}else if(mode==='arena')enemy={name:'Arena Wraith',hp:1500,atk:110};else enemy={name:'The Hollow Shogun',hp:3200,atk:145};const formation=playerRow(req.user.id).formation;if(!formation.length)return res.status(400).json({error:'Create a formation first'});const heroes=formation.map(id=>CHARACTERS.find(c=>c.id===id)).filter(Boolean).map(c=>({...c,maxHp:c.hp,hp:c.hp,chakra:100,dead:false}));const id=crypto.randomBytes(12).toString('hex');battles.set(id,{id,userId:req.user.id,mode,mission,enemy:{name:enemy.name,maxHp:enemy.hp,hp:enemy.hp,atk:enemy.atk,dead:false},heroes,turn:0,round:1,log:[`A wild ${enemy.name} appears!`],status:'active'});res.json(battleView(battles.get(id)))});
app.post('/api/battle/action',auth,(req,res)=>{
 const b=battles.get(req.body.battleId);
 if(!b||b.userId!==req.user.id)return res.status(404).json({error:'Battle not found'});
 if(b.status!=='active')return res.status(400).json({error:'Battle has ended'});
 const type=['basic','skill','ultimate'].includes(req.body.type)?req.body.type:'basic';
 const hero=b.heroes[b.turn];
 if(!hero||hero.dead){b.turn=(b.turn+1)%b.heroes.length;return res.json(battleView(b))}
 let damage=0,healing=0,variance=.9+Math.random()*.2;
 if(type==='basic')damage=Math.round(hero.atk*(.72+Math.random()*.18)*variance);
 else if(type==='skill'){if(hero.chakra<30)return res.status(400).json({error:'Not enough chakra'});hero.chakra-=30;damage=Math.round(hero.atk*1.55*variance)}
 else{if(hero.chakra<100)return res.status(400).json({error:'Ultimate needs 100 chakra'});hero.chakra=0;damage=Math.round(hero.atk*2.35*variance)}
 const crit=Math.random()<.18;if(crit)damage=Math.round(damage*1.7);
 if(hero.role==='Healer'||hero.role==='Support')healing=Math.round(hero.atk*(type==='ultimate'?1.8:.9));
 b.enemy.hp=Math.max(0,b.enemy.hp-damage);
 b.log.push(`${hero.name} used ${type==='basic'?'Basic Attack':type==='skill'?hero.skill:hero.ult}${crit?' — CRITICAL!':''}: ${damage} damage${healing?`, ${healing} heal`:''}.`);
 if(healing)b.heroes.forEach(h=>{if(!h.dead)h.hp=Math.min(h.maxHp,h.hp+healing)});
 if(b.enemy.hp<=0){
  b.status='victory';b.reward={coins:b.mode==='boss'?900:b.mode==='arena'?300:(b.mission?.reward.coins||200),xp:b.mode==='boss'?500:b.mode==='arena'?180:(b.mission?.reward.xp||100)};
  db.prepare('UPDATE users SET coins=coins+?,xp=xp+?,energy=energy-1 WHERE id=?').run(b.reward.coins,b.reward.xp,b.userId);
  const u=db.prepare('SELECT * FROM users WHERE id=?').get(b.userId),lv=1+Math.floor(u.xp/500);
  db.prepare('UPDATE users SET level=? WHERE id=?').run(lv,b.userId);
  if(b.mission){const p=playerRow(b.userId);p.missions[b.mission.id]=true;db.prepare('UPDATE players SET missions=? WHERE user_id=?').run(JSON.stringify(p.missions),b.userId)}
  b.log.push(`Victory! Earned ${b.reward.coins} coins and ${b.reward.xp} XP.`);
  return res.json(battleView(b));
 }
 b.turn=(b.turn+1)%b.heroes.length;const target=b.heroes[b.turn];
 if(target&&!target.dead){const enemyDamage=Math.round(b.enemy.atk*(.85+Math.random()*.3));target.hp=Math.max(0,target.hp-enemyDamage);b.log.push(`${b.enemy.name} strikes ${target.name} for ${enemyDamage} damage.`)}
 b.heroes.forEach(h=>{if(h.hp>0&&h.chakra<100)h.chakra=Math.min(100,h.chakra+18)});
 if(b.heroes.every(h=>h.hp<=0)){b.status='defeat';b.log.push('The formation has fallen...')}
 b.round++;res.json(battleView(b));
});
app.post('/api/recruit',auth,(req,res)=>{const c=CHARACTERS.find(x=>x.id===req.body.characterId),p=playerRow(req.user.id);if(!c)return res.status(404).json({error:'Unknown character'});if(p.roster.includes(c.id))return res.status(400).json({error:'Character already recruited'});const cost=c.rarity==='SSR'?300:c.rarity==='SR'?180:100;if(req.user.gems<cost)return res.status(400).json({error:'Not enough moon shards'});db.prepare('UPDATE users SET gems=gems-? WHERE id=?').run(cost,req.user.id);db.prepare('UPDATE players SET roster=? WHERE user_id=?').run(JSON.stringify([...p.roster,c.id]),req.user.id);res.json(cleanUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)))});
app.post('/api/daily',auth,(req,res)=>{db.prepare('UPDATE users SET coins=coins+500,gems=gems+20,energy=20 WHERE id=?').run(req.user.id);res.json(cleanUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)))});
app.get('/api/rankings',(_req,res)=>res.json(db.prepare('SELECT display_name AS name,level,xp,title FROM users ORDER BY xp DESC,level DESC LIMIT 20').all()));
app.get('/api/guilds',auth,(req,res)=>res.json(db.prepare('SELECT g.id,g.name,g.leader_id,u.display_name AS leader FROM guilds g JOIN users u ON u.id=g.leader_id').all()));
app.post('/api/guilds',auth,(req,res)=>{const name=String(req.body.name||'').trim();if(name.length<3||name.length>24)return res.status(400).json({error:'Guild name must be 3-24 characters'});if(req.user.guild)return res.status(400).json({error:'Leave your current guild first'});if(db.prepare('SELECT id FROM guilds WHERE name=?').get(name))return res.status(409).json({error:'Guild name taken'});const info=db.prepare('INSERT INTO guilds(name,leader_id) VALUES(?,?)').run(name,req.user.id);db.prepare('UPDATE users SET guild=? WHERE id=?').run(name,req.user.id);res.status(201).json({id:info.lastInsertRowid,name})});
app.get('/api/friends',auth,(req,res)=>res.json(db.prepare(`SELECT u.id,u.display_name,u.level,u.title,f.status,f.requester_id FROM friends f JOIN users u ON u.id=CASE WHEN f.requester_id=? THEN f.target_id ELSE f.requester_id END WHERE f.requester_id=? OR f.target_id=?`).all(req.user.id,req.user.id,req.user.id)));
app.post('/api/friends',auth,(req,res)=>{const u=db.prepare('SELECT id FROM users WHERE lower(username)=lower(?) OR lower(display_name)=lower(?)').get(req.body.username,req.body.username);if(!u)return res.status(404).json({error:'Player not found'});if(u.id===req.user.id)return res.status(400).json({error:'You cannot friend yourself'});try{db.prepare('INSERT INTO friends(requester_id,target_id,status) VALUES(?,?,"pending")').run(req.user.id,u.id)}catch(e){return res.status(409).json({error:'Friend request already exists'})}res.json({ok:true})});
app.post('/api/admin/reward',auth,(req,res)=>{if(req.user.username!=='admin')return res.status(403).json({error:'Administrator only'});db.prepare('UPDATE users SET coins=coins+?,gems=gems+? WHERE id=?').run(Number(req.body.coins)||0,Number(req.body.gems)||0,req.body.userId);res.json({ok:true})});
app.use(express.static(path.join(__dirname,'public')));
app.get('/{*splat}',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
const PORT=process.env.PORT||3000;
app.listen(PORT,'0.0.0.0',()=>console.log(`Gear5 server running on http://0.0.0.0:${PORT}`));
