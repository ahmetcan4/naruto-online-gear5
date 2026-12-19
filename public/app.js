const app=document.getElementById('app');
let token=localStorage.getItem('gear5_token'),user=null,characters=[],missions=[],screen='World',battle=null,selectedFormation=[];
const api=async(path,options={})=>{
 const r=await fetch(path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})}});
 let data;try{data=await r.json()}catch(e){data={error:'Server response error'}}
 if(!r.ok)throw new Error(data.error||'Request failed');return data;
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const menu=[['World','◈'],['Profile','◆'],['Characters','♟'],['Formation','⌘'],['Inventory','▣'],['Equipment','◉'],['Skills','✦'],['Missions','⚔'],['Story','📜'],['World Map','🗺'],['Arena','⚔'],['Boss','☠'],['Friends','♚'],['Guild','旗'],['Rankings','♛'],['Events','✧'],['Shop','◒'],['Settings','⚙'],['Admin','⌁']];

async function boot(){
 if(token){try{user=await api('/api/me');characters=await api('/api/characters');missions=await api('/api/missions');render()}catch(e){localStorage.removeItem('gear5_token');token=null;renderAuth()}}
 else renderAuth();
}

function portrait(c,large=false){
 const hue={Void:'155,85,255',Wind:'61,215,171',Fire:'242,103,65',Light:'250,214,92',Lightning:'110,210,255',Water:'75,155,255',Shadow:'137,82,210',Earth:'185,139,92'}[c.element]||'77,211,143';
 return `<div class="portrait ${large?'large':''}" style="--glow:rgb(${hue})"><div class="moon"></div><div class="face"><i></i></div><span class="rank">${c.rarity}</span></div>`;
}

function renderAuth(){
 app.innerHTML=`<main class="auth-screen"><div class="auth-bg"></div><section class="brand-panel"><div class="brand-mark">五</div><div><div class="overline">GEAR5 PRESENTS</div><h1>SHINOBI<br><em>REQUiem</em></h1></div><p class="tagline">Forge your chakra. Command the veil.</p></section><section class="auth-card"><div class="auth-tabs"><button class="active" data-auth="login">Sign In</button><button data-auth="register">New Shinobi</button></div><form id="authForm"><label>Shinobi Name<input name="username" placeholder="Enter username" required autocomplete="username"/></label><label id="nameField" class="hidden">Display Name<input name="displayName" placeholder="Choose your in-game name" autocomplete="name"/></label><label>Password<div class="password-wrap"><input name="password" type="password" placeholder="Minimum 6 characters" required autocomplete="current-password"/><span>◉</span></div></label><button class="primary" type="submit">ENTER THE REALM <span>›</span></button><div id="authError" class="error"></div></form><div class="server-status"><i></i> SERVER STATUS <strong>ONLINE</strong></div></section></main>`;
 document.querySelectorAll('[data-auth]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('[data-auth]').forEach(x=>x.classList.remove('active'));b.classList.add('active');
  document.getElementById('nameField').classList.toggle('hidden',b.dataset.auth==='login');
  document.querySelector('[name=password]').autocomplete=b.dataset.auth==='login'?'current-password':'new-password';
 });
 document.getElementById('authForm').onsubmit=async e=>{
  e.preventDefault();const fd=new FormData(e.target),register=document.querySelector('[data-auth].active').dataset.auth==='register';
  const body={username:fd.get('username'),password:fd.get('password'),...(register?{displayName:fd.get('displayName')}:{})};
  try{const d=await api(`/api/auth/${register?'register':'login'}`,{method:'POST',body:JSON.stringify(body)});token=d.token;localStorage.setItem('gear5_token',token);user=d.user;characters=await api('/api/characters');missions=await api('/api/missions');render()}
  catch(err){document.getElementById('authError').textContent=err.message}
 };
}

function topbar(){
 return `<header class="topbar"><button class="brand-mini" onclick="navigate('World')"><b>五</b><span>SHINOBI<span>REQUiem</span></span></button><div class="resources"><div><i class="coin">◉</i><span>${user.coins}</span><button>+</button></div><div><i class="gem">◆</i><span>${user.gems}</span><button>+</button></div><div><i class="bolt">ϟ</i><span>${user.energy}/20</span></div></div><div class="profile-chip" onclick="navigate('Profile')"><div class="avatar-mini">${esc(user.displayName[0])}</div><div><strong>${esc(user.displayName)}</strong><span>Lv. ${user.level} · ${esc(user.title)}</span></div></div></header>`;
}
function render(){
 if(!user)return renderAuth();
 app.innerHTML=`<div class="game-shell">${topbar()}<aside class="rail">${menu.map(([n,i])=>`<button class="${n===screen?'active':''}" onclick="navigate('${n}')"><span>${i}</span><b>${n}</b></button>`).join('')}</aside><main class="content">${screenView()}</main></div>`;
 bindScreen();
}
async function navigate(name){screen=name;if(name==='Friends')await loadPanelData('friends');if(name==='Guild')await loadPanelData('guilds');if(name==='Rankings')await loadPanelData('rankings');render();window.scrollTo(0,0)}
window.navigate=navigate;

function screenView(){
 if(battle)return battleView();
 const views={
 World:worldView,Profile:profileView,Characters:charactersView,Formation:formationView,Inventory:inventoryView,Equipment:inventoryView,
 Skills:skillsView,Missions:missionsView,Story:missionsView,'World Map':mapView,Arena:arenaView,Boss:arenaView,
 Friends:socialView,Guild:guildView,Rankings:rankingsView,Events:eventsView,Shop:shopView,Settings:settingsView,Admin:adminView
 };
 return (views[screen]||worldView)();
}
function panel(title,subtitle='',body=''){return `<section class="page-head"><div><div class="eyebrow">GEAR5 / ${screen.toUpperCase()}</div><h1>${title}</h1><p>${subtitle}</p></div></section>${body}`}

function worldView(){
 return panel('Shadow Province','The ancient lands await their next guardian',`<div class="world-grid"><article class="hero-banner"><div class="banner-copy"><div class="live-tag"><i></i> ACTIVE EVENT</div><h2>THE VEIL<br>OF <em>ASH</em></h2><p>Dark forces gather beyond the eastern ridge.</p><button class="primary" onclick="navigate('Story')">CONTINUE STORY <span>›</span></button></div><div class="banner-art"><div class="sun"></div><div class="warrior"><i></i></div></div></article><aside class="world-cards"><article onclick="navigate('Missions')"><div class="card-art mission-art"></div><div><span>DAILY MISSIONS</span><b>3 / 5</b></div></article><article onclick="navigate('Arena')"><div class="card-art arena-art"></div><div><span>PVP ARENA</span><b>Rank 1,284</b></div></article><article onclick="navigate('Boss')"><div class="card-art boss-art"></div><div><span>WORLD BOSS</span><b>12:44:18</b></div></article></aside></div><div class="quick-row">${user.formation.slice(0,5).map(id=>{const c=characters.find(x=>x.id===id);return c?`<button class="quick-char" onclick="navigate('Formation')">${portrait(c)}<div><b>${c.name}</b><span>${c.role} · ${c.element}</span></div></button>`:''}).join('')}</div>`);
}
function profileView(){return panel('Ninja Record','Your identity across the provinces',`<div class="profile-grid"><article class="profile-main"><div class="crest">五</div><div><span>LV. ${user.level}</span><h2>${esc(user.displayName)}</h2><p>${esc(user.title)}</p><div class="xp"><i style="width:${Math.min(100,user.xp%500/5)}%"></i></div></div></article><article class="stat-box"><b>${user.formation.length}</b><span>ACTIVE FORMATION</span></article><article class="stat-box"><b>${user.roster.length}</b><span>UNLOCKED SHINOBI</span></article><article class="stat-box"><b>${Object.keys(user.missions).length}</b><span>MISSIONS CLEARED</span></article></div>`)}
function charactersView(){return panel('Shinobi Archive','Recruit, inspect, and awaken your warriors',`<div class="character-grid">${characters.map(c=>{const owned=user.roster.includes(c.id);return `<article class="character-card ${owned?'owned':''} ${c.rarity==='SSR'?'ssr':''}">${portrait(c)}<div class="char-info"><div><b>${c.name}</b><span>${c.rarity} · ${c.role}</span></div><p>${c.element} · ATK ${c.atk} · HP ${c.hp}</p><button ${owned?'disabled':''} onclick="recruit('${c.id}')">${owned?'OWNED':`RECRUIT ${c.rarity==='SSR'?300:c.rarity==='SR'?180:100} ◆`}</button></div></article>`}).join('')}</div>`)}
function formationView(){
 if(!selectedFormation.length)selectedFormation=[...user.formation];
 const owned=characters.filter(c=>user.roster.includes(c.id));
 return panel('Battle Formation','Build a five-shinobi formation',`<div class="formation-layout"><div class="formation-stage">${[0,1,2,3,4].map(i=>{const c=characters.find(x=>x.id===selectedFormation[i]);return c?`<button class="formation-slot filled" onclick="toggleFormation('${c.id}')">${portrait(c,true)}<b>${c.name}</b></button>`:`<button class="formation-slot" onclick="document.querySelector('.roster-picker')?.scrollIntoView()"><span>+</span><b>EMPTY SLOT</b></button>`}).join('')}</div><aside class="formation-aside"><h3>FORMATION FORCE</h3><div class="power-ring"><strong>${selectedFormation.reduce((n,id)=>n+(characters.find(c=>c.id===id)?.atk||0),0)}</strong><span>POWER</span></div><button class="primary" onclick="saveFormation()">SAVE FORMATION</button></aside></div><h3 class="section-title">AVAILABLE SHINOBI</h3><div class="roster-picker">${owned.map(c=>`<button class="${selectedFormation.includes(c.id)?'selected':''}" onclick="toggleFormation('${c.id}')">${portrait(c)}<b>${c.name}</b><span>${c.role}</span></button>`).join('')}</div>`);
}
function inventoryView(){return panel(screen==='Inventory'?'Armory Cache':'Equipment Forge','Manage relics and field resources',`<div class="inventory-grid">${[['Moon Relic','Legendary','◆ 14'],['Crimson Crest','Epic','◆ 8'],['Void Scroll','Rare','× 3'],['Wind Charm','Rare','× 5']].map((x,i)=>`<article><div class="item-orb item-${i}">✦</div><b>${x[0]}</b><span>${x[1]}</span><strong>${x[2]}</strong><button>UPGRADE</button></article>`).join('')}</div>`)}
function skillsView(){return panel('Ninjutsu Academy','Master skills and awakening traits',`<div class="skill-grid">${characters.filter(c=>user.roster.includes(c.id)).map(c=>`<article><div class="skill-icon">${c.element[0]}</div><div><span>${c.element.toUpperCase()} PASSIVE</span><h3>${c.passive}</h3><p>Permanent formation bonus based on ${c.element} affinity.</p></div><button>LV. 1</button></article><article><div class="skill-icon ult">✦</div><div><span>ULTIMATE · 100 CHAKRA</span><h3>${c.ult}</h3><p>Server-authoritative high-impact combat technique.</p></div><button>READY</button></article>`).join('')}</div>`)}
function missionsView(){
 return panel(screen==='Story'?'Campaign Chapters':'Mission Board','PvE encounters and chapter progression',`<div class="mission-map">${missions.map((m,i)=>`<article class="${i>0&&i>Object.keys(user.missions).length?'locked':''}"><div class="mission-number">${i+1}</div><div><span>CHAPTER ${m.chapter}</span><h3>${m.title}</h3><p>Enemy: ${m.enemy} · Lv. ${m.level}</p></div><div class="reward">+${m.reward.coins} <i>◉</i></div><button onclick="startBattle('mission','${m.id}')">${user.missions[m.id]?'REPLAY':'ENTER'} ›</button></article>`).join('')}</div>`);
}
function mapView(){return panel('World Map','Choose your route through the provinces',`<div class="map"><div class="map-node node-1"><b>01</b><span>Village</span></div><div class="map-node node-2"><b>02</b><span>Bamboo Marsh</span></div><div class="map-node node-3"><b>03</b><span>Obsidian Ridge</span></div><div class="map-node node-4"><b>04</b><span>Storm Throne</span></div><svg><path d="M130 310 C220 240,300 290,390 190 S580 180,720 110"/></svg></div>`)}
function arenaView(){return panel(screen==='Arena'?'PvP Arena':'World Boss','Test your formation against ranked challengers',`<div class="arena-hero"><div><span>${screen==='Arena'?'SEASON 08':'WORLD EVENT'}</span><h2>${screen==='Arena'?'ARENA OF THUNDER':'HOLLOW SHOGUN'}</h2><p>${screen==='Arena'?'Climb the ranks in server-backed PvP matchmaking.':'Coordinate in a limited-time raid against the Hollow Shogun.'}</p><button class="primary" onclick="startBattle('${screen==='Arena'?'arena':'boss'}')">${screen==='Arena'?'MATCH & FIGHT':'JOIN BATTLE'} <span>›</span></button></div></div>`)}
function socialView(){const body=window.friendsData||[];let rows=body.map(f=>' <article><div class="avatar-mini">'+esc(f.display_name[0])+'</div><div><b>'+esc(f.display_name)+'</b><span>Lv. '+f.level+' · '+esc(f.title)+'</span></div><strong>'+f.status+'</strong></article>').join('');if(!rows)rows='<p class="empty">No player connections yet.</p>';return panel('Friends','Real player connections and private request status','<div class="social-layout"><form class="inline-form" id="friendForm"><input name="username" placeholder="Username or display name"/><button>ADD FRIEND</button></form><div class="list-panel">'+rows+'</div></div>')}
function guildView(){const body=window.guildData||[];let rows=body.map(g=>' <article><div class="guild-seal">旗</div><div><b>'+esc(g.name)+'</b><span>Led by '+esc(g.leader)+'</span></div></article>').join('');if(!rows)rows='<p class="empty">No guilds have been founded.</p>';return panel('Guild Hall','Create or join a real shinobi guild','<div class="social-layout"><form class="inline-form" id="guildForm"><input name="name" placeholder="Guild name"/><button>CREATE GUILD</button></form><div class="list-panel">'+rows+'</div></div>')}
function rankingsView(){const rows=(window.rankData||[]).map((r,i)=>' <article><b class="rank-num">'+(i+1)+'</b><div class="avatar-mini">'+esc(r.name[0])+'</div><div><strong>'+esc(r.name)+'</strong><span>'+esc(r.title)+'</span></div><em>Lv. '+r.level+'</em><strong>'+r.xp+' XP</strong></article>').join('')||'<p class="empty">No players ranked.</p>';return panel('Hall of Legends','Live leaderboard from real player progression','<div class="ranking-list">'+rows+'</div>')}
function eventsView(){return panel('Live Events','Limited missions and seasonal rewards',`<div class="event-grid"><article><span>ENDS IN 18H</span><h2>PHANTOM FESTIVAL</h2><p>Win 3 arena battles for a 20% shard boost.</p><button onclick="navigate('Arena')">JOIN</button></article><article><span>DAILY RESET</span><h2>SHADOW CACHE</h2><p>Claim daily coins, shards, and energy.</p><button onclick="claimDaily()">CLAIM</button></article></div>`)}
function shopView(){return panel('Moon Market','Resources and character recruitment',`<div class="shop-grid">${[['Starter Chakra','x20','250 ◉'],['Moon Shards','x100','$4.99'],['War Chest','Rare loot','800 ◆'],['Energy Flask','Restore 20','300 ◉']].map((x,i)=>`<article><div class="shop-gem">${i===1?'◆':'◉'}</div><b>${x[0]}</b><span>${x[1]}</span><button>${x[2]}</button></article>`).join('')}</div>`)}
function settingsView(){return panel('Settings','Account and interface preferences',`<div class="settings-list"><article><div><b>Battle Effects</b><span>Animated combat feedback</span></div><label class="toggle on"><input type="checkbox" checked/></label></article><article><div><b>Music</b><span>Ambient interface audio</span></div><label class="toggle"><input type="checkbox"/></label></article><article><button class="logout" onclick="logout()">SIGN OUT</button></article></div>`)}
function adminView(){return panel('Admin Console','Protected server configuration',`<div class="admin-grid"><article><h3>Server Status</h3><p><i></i> SQLite persistence online</p><p><i></i> Combat API online</p></article><article><h3>Grant Player Rewards</h3><form id="adminForm"><input name="userId" type="number" placeholder="User ID" required/><input name="coins" type="number" placeholder="Coins"/><input name="gems" type="number" placeholder="Gems"/><button>APPLY</button></form></article></div>`)}

async function loadPanelData(kind){
 try{if(kind==='friends')window.friendsData=await api('/api/friends');if(kind==='guilds')window.guildData=await api('/api/guilds');if(kind==='rankings')window.rankData=await api('/api/rankings')}catch(e){window[`${kind}Data`]=[]}
}
async function bindScreen(){
 if(document.getElementById('friendForm'))document.getElementById('friendForm').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);try{await api('/api/friends',{method:'POST',body:JSON.stringify({username:fd.get('username')})});navigate('Friends')}catch(err){alert(err.message)}};
 if(document.getElementById('guildForm'))document.getElementById('guildForm').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);try{await api('/api/guilds',{method:'POST',body:JSON.stringify({name:fd.get('name')})});user=await api('/api/me');navigate('Guild')}catch(err){alert(err.message)}};
 if(document.getElementById('adminForm'))document.getElementById('adminForm').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);try{await api('/api/admin/reward',{method:'POST',body:JSON.stringify({userId:Number(fd.get('userId')),coins:Number(fd.get('coins')||0),gems:Number(fd.get('gems')||0)})});alert('Rewards applied')}catch(err){alert(err.message)}};
}

window.toggleFormation=id=>{const i=selectedFormation.indexOf(id);if(i>=0)selectedFormation.splice(i,1);else if(selectedFormation.length<5)selectedFormation.push(id);render()};
window.saveFormation=async()=>{try{const d=await api('/api/formation',{method:'POST',body:JSON.stringify({formation:selectedFormation})});user.formation=d.formation;render()}catch(e){alert(e.message)}};
window.recruit=async id=>{try{user=await api('/api/recruit',{method:'POST',body:JSON.stringify({characterId:id})});render()}catch(e){alert(e.message)}};
window.claimDaily=async()=>{try{user=await api('/api/daily',{method:'POST'});render()}catch(e){alert(e.message)}};
window.logout=async()=>{try{await api('/api/auth/logout',{method:'POST'})}catch(e){};token=null;localStorage.removeItem('gear5_token');renderAuth()};

async function startBattle(mode,missionId){
 try{battle=await api('/api/battle/start',{method:'POST',body:JSON.stringify({mode,missionId})});render()}catch(e){alert(e.message)}
}
window.startBattle=startBattle;

function battleView(){
 const b=battle;
 return `<div class="battle-page"><div class="battle-top"><button onclick="battle=null;render()">‹ EXIT</button><div><span>TURN ${b.round}</span><h2>${esc(b.enemy.name)}</h2></div><b>${b.status==='active'?'COMBAT':b.status.toUpper()}</b></div><div class="battle-field"><div class="enemy-stage"><div class="enemy-shadow"></div><div class="enemy-model"><i></i><b>☠</b></div><div class="enemy-health"><span>${esc(b.enemy.name)}</span><div><i style="width:${100*b.enemy.hp/b.enemy.maxHp}%"></i></div><strong>${b.enemy.hp}/${b.enemy.maxHp}</strong></div></div><div class="hero-stage">${b.heroes.map((h,i)=>`<article class="${i===b.turn&&b.status==='active'?'turn':''} ${h.hp<=0?'dead':''}">${portrait(h,true)}<div><b>${h.name}</b><div class="hp"><i style="width:${100*h.hp/h.maxHp}%"></i></div><span>HP ${h.hp}/${h.maxHp} · CP ${h.chakra}</span></div></article>`).join('')}</div></div><div class="battle-controls"><div class="battle-log">${b.log.map(x=>`<p>${esc(x)}</p>`).join('')}</div>${b.status==='active'?`<div class="action-grid"><button onclick="battleAction('basic')"><b>BASIC</b><span>Quick strike</span></button><button onclick="battleAction('skill')"><b>SKILL</b><span>30 chakra</span></button><button class="ult" onclick="battleAction('ultimate')"><b>ULTIMATE</b><span>100 chakra</span></button></div>`:`<div class="victory-panel"><h2>${b.status==='victory'?'VICTORY':'DEFEAT'}</h2>${b.reward?`<p>+${b.reward.coins} coins · +${b.reward.xp} XP</p>`:''}<button class="primary" onclick="battle=null;user=awaitUser();render()">RETURN</button></div>`}</div></div>`;
}
async function awaitUser(){return api('/api/me')}
window.battleAction=async type=>{try{battle=await api('/api/battle/action',{method:'POST',body:JSON.stringify({battleId:battle.id,type})});if(battle.status==='victory'||battle.status==='defeat')user=await api('/api/me');render()}catch(e){alert(e.message)}};

boot();
