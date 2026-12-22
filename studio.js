import { poster } from './public/type.js';
// WATCH_ROOMS=0 turns the rooms off everywhere
export const ROOMS_ON = process.env.WATCH_ROOMS !== '0';

export const groups = [
  { id:'home', label:'After a stroke', topic:'After a stroke', title:'Back in the kitchen',
    question:'Which daily task did you find a new way to do after a stroke?',
    about:'Making a meal, doing the wash, getting dressed, planning a week. See how people find their way back to each one.',
    videos:['aBsEHBmAIVo','G4-f2Jqp5jo','iCTpnGckX_I','XS357HiGea4','ik6uCpbkKDo'] },
  { id:'food', label:'Food', topic:'Food', title:'Around the table',
    question:'What meal do you love making with your family?',
    about:'Cook along with a nutrition scientist and a dietitian. Then find out where the salt hides and how to shop on a budget.',
    videos:['gdlVJOkmJd4','zJY3KEF-_MU','0Hku9svJUcY','BmPuIaXEMkY','CIOTMZdq9To'] },
  { id:'pressure', label:'Blood pressure', topic:'Blood pressure', title:'My first week with a cuff',
    question:'What helped you remember to check your pressure at home?',
    about:'See how a home cuff works and hear about taking medicine as directed.',
    videos:['rXTQAHwOdtU','XbLmIoyDJuE','jyzjgIXTKzE'] },
  { id:'company', label:'Supporting someone', topic:'Caring for someone', title:'A little company',
    question:'What did someone do that made a hard day easier?',
    about:'For the person who does the driving, the cooking and the worrying. Then try a seated workout with a friend.',
    videos:['50XovM9ouQI','x9zFzOXatYA','n6uIOj5SMtQ','q88PrTp2kH0'] },
  { id:'rest', label:'Rest', topic:'Just talking', title:'Set it down a minute',
    question:'What helps you settle at the end of a long day?',
    about:'Breathe along with a doctor. Then try four small changes for better sleep.',
    videos:['utAEZj_LzEA','BszhjnHOX_E'] },
  { id:'stories', label:'People’s stories', topic:'After a scare', title:'How they came through',
    question:'What do you wish you’d known before your scare?',
    about:'Wakisha was a nursing assistant and a new mother when she had a heart attack at 31. Kathryn was nervous about rehab, then finished 12 weeks of it.',
    videos:['BkC9jg3ji6I','jP9of5XJdBs'] }
];
export const discuss = g => '/heart-to-heart?topic=' + encodeURIComponent(g.topic) + '&amp;start=' + g.id + '#talk';
export const welcome = `<section class="welcome">
<div class="coachArt"><div class="ripples" aria-hidden="true"><i></i><i></i><i></i></div>
<img src="/img/veola-cut.webp" width="614" height="878" alt="Veola Davis smiling" loading="lazy"></div>
<div class="intro"><p class="signature">Veola Davis, RN &nbsp; / &nbsp; Florissant, Missouri</p>
<h2>Pull up<br>a chair.</h2>
<p>Veola knows what it’s like to work on her own blood pressure. In 2015, she made heart health the focus of her nursing work. She’s also brought health outreach to her community with Walgreens, Costco and SSM DePaul Hospital.</p>
<a class="more" href="/veola#record">See Veola’s story and sources</a></div>
</section>`;
export const circle = `<section class="circle"><h2>What’s on your mind?</h2>
<div class="chips" aria-label="Choose a conversation" role="group">${groups.map((g,i)=>`<button data-circle="${g.id}" aria-pressed="${!i}">${g.label}</button>`).join('')}</div>
${groups.map((g,i)=>`<div data-story="${g.id}" ${i?'hidden':''}><h3>${g.question}</h3><div><p>${g.about}</p>
<p class="acts"><a class="go" href="${discuss(g)}">Talk about it</a><a class="more" href="/watch?set=${g.id}">Watch together →</a></p></div></div>`).join('')}
</section>`;
export const studioHead = `<div class="watchHead">${poster([['Watch',120],['together',78]],'h1','open')}
<div><p>Pick a topic and the videos come to the table. Move them around, look closer${ROOMS_ON ? ', or send somebody a code and watch at the same time' : ' and keep your notes'}.</p>
<p class="acts">${ROOMS_ON ? '<a class="go" href="#company">Watch with somebody</a>' : ''}<a class="more" href="/take#visit">Make a visit sheet</a></p></div></div>
<div class="chips" role="group" aria-label="Watch a collection">${groups.map(g=>`<button data-set="${g.id}" data-list="${g.videos.join(',')}">${g.label}</button>`).join('')}</div>
${groups.map(g=>`<div data-guide="${g.id}" hidden><h2>${g.title}</h2><p>${g.about}</p><p><b>${g.question}</b></p><a class="more" href="${discuss(g)}">Join this conversation</a></div>`).join('')}`;
// Two to six people, one pad. The room lives in the server's memory while people are in it, and nowhere else (rooms.js).
export const company = !ROOMS_ON ? '' : `<section id="company" aria-label="Watch with somebody"><div id="lobby"><div><h2>Watch with<br>somebody</h2><p>Your sister in Memphis. Your friend from church. Make a room and give them the code. Add a video, trade two, play or pause, and everybody sees it.</p></div>
<form id="openRoom"><label>Your first name<input name="name" maxlength="24" autocomplete="given-name" required></label><button class="go">Make a room</button></form>
<form id="joinRoom"><label>Your first name<input name="name" maxlength="24" autocomplete="given-name" required></label><label>Room code<input class="code" name="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><button class="go">Come in</button></form></div>
<div id="roomIn" hidden><div class="roomhead"><h2>Room <b id="roomCode"></b></h2><p class="acts"><button type="button" class="go" id="copyRoom">Copy the invitation</button><button type="button" class="more" id="leaveRoom">Leave the room</button></p></div>
<ul id="couch" aria-label="Who’s here"></ul>
<div class="talkrow"><ol id="roomTalk" role="log" aria-label="Room chat" tabindex="0"></ol><div><div class="chips" role="group" aria-label="Say it with one tap">${['Pause a second', 'Play that again', 'That’s me!', 'I need a break', 'Tell me more'].map(t => `<button type="button" data-tap="${t}">${t}</button>`).join('')}</div><form id="roomSay"><label>Say something<input name="text" maxlength="300" autocomplete="off" required></label><button class="go">Send</button><button type="button" class="more" id="sendHeart">Send a heart</button></form></div></div></div>
<p class="roomsaid" role="status"></p><p class="fine">A room holds six people and closes after three hours. Anyone with the code can come in. The chat isn’t saved, and nobody from this site is watching it, so it can’t get you help. In an emergency, call 911.</p></section>`;
export const takeaway = `<section id="takeaway"><div><h2>For my next visit</h2><p>Bring your questions and video links with you. Write here or print a blank sheet. Notes you kept on the video pad are added for you. What you type stays on this device.</p></div>
<div><label>What stood out to me<textarea rows="3" maxlength="1500"></textarea></label>
<label>What I want to ask<textarea rows="3" maxlength="1500"></textarea></label>
<label>One thing I’ll follow up on<textarea rows="2" maxlength="1500"></textarea></label>
<div class="acts"><button class="go" id="getSheet">Download my sheet</button><button class="more" id="printSheet">Print</button><a class="more" href="/take">More sheets to take home</a></div></div>
<pre id="paper"></pre></section>`;
