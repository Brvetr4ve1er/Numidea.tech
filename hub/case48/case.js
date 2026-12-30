/* Season 01 • standalone simulation. Keep the public snapshot separate from the private notebook. */
(() => {
'use strict';
const main=document.querySelector('main'), key='numidea.lanterne.48.v1';
const langs=['en','fr','ar'];
let lang=new URLSearchParams(location.search).get('lang') || 'en';
if(!langs.includes(lang)) lang='en';
const t=str=>str.split('|')[langs.indexOf(lang)];
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=v=>String(v).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[\s,٬]/g,'');
const titles=[
'Intake|Accueil|الاستقبال','Evidence|Pièces|الأدلة','Timeline|Chronologie|التسلسل','Accounts|Comptes|الحسابات','Verdict|Verdict|القرار','Field test|Épreuve|الاختبار','Passport|Passeport|الجواز'];
const badges=[
['◈','Source analysis|Analyse des sources|تحليل المصادر','Separate a claim from a record|Distinguer déclaration et registre|تمييز الادعاء عن السجل'],
['◷','Reconstruction|Reconstitution|إعادة البناء','Order five events|Ordonner cinq événements|ترتيب خمسة أحداث'],
['∑','Reconciliation|Rapprochement|مطابقة الحسابات','Balance both orders and costs|Rapprocher commandes et coûts|مطابقة الطلبين والتكاليف'],
['⚖','Judgment|Discernement|حسن التقدير','Support a decision with records|Justifier une décision avec des pièces|تبرير القرار بأدلة'],
['✦','Transfer|Mise en pratique|تطبيق مستقل','Solve a fresh case unaided|Résoudre un nouveau cas sans aide|حل قضية جديدة دون مساعدة']];
const paths=['Scout|Éclaireur|كشّاف','Analyst|Analyste|محلّل','Guardian|Gardien|حارس'];
const docs=[
['Invoice 417|Facture 417|فاتورة 417','08:12 · BBA / 417\nN. Amari · 12 × 4 000 DA\nTransfer before dispatch. No discount. Deposit carried over from yesterday.|08:12 · BBA / 417\nN. Amari · 12 × 4 000 DA\nVirement avant départ. Aucune remise. Acompte de la veille à déduire.|08:12 · BBA / 417\nن. عماري · 12 × 4 000 دج\nتحويل قبل الإرسال. لا خصم. تُحتسب دفعة الأمس.'],
['Client chat|Chat client|محادثة العميل','09:16 · N. Amari\n“Sent the rest. Please hurry.”\nImage · 36 000 DA / R82 / scheduled for 14:00. Status cropped.|09:16 · N. Amari\n« Le reste est envoyé. Faites vite. »\nImage · 36 000 DA / R82 / programmé à 14 h. Statut coupé.|09:16 · ن. عماري\n«بعثت الباقي، زربوا شوية.»\nصورة · 36 000 دج / R82 / مجدول على 14:00. الحالة مقصوصة.'],
['Merchant ledger|Relevé marchand|كشف المتجر','Posted credits through 11:00 · all accounts\nYesterday 17:45 · +12 000 · 417 / A11\nToday 09:22 · +36 000 · 471 / R28\nToday 10:05 · +8 000 · 412 / C14\nNo other entries.|Crédits comptabilisés à 11 h · tous comptes\nHier 17:45 · +12 000 · 417 / A11\nCe jour 09:22 · +36 000 · 471 / R28\nCe jour 10:05 · +8 000 · 412 / C14\nAucune autre écriture.|الدفعات المقيّدة حتى 11:00 · كل الحسابات\nأمس 17:45 · +12 000 · 417 / A11\nاليوم 09:22 · +36 000 · 471 / R28\nاليوم 10:05 · +8 000 · 412 / C14\nلا قيود أخرى.'],
['Dispatch log|Journal des départs|سجل الإرسال','09:31 · 417 → PAID / Samir / manual\n09:38 · label printed\n09:44 · parcel scanned aboard van 6\n11:00 · no delivery scan.|09:31 · 417 → PAYÉ / Samir / manuel\n09:38 · étiquette imprimée\n09:44 · colis scanné dans le fourgon 6\n11:00 · aucune livraison enregistrée.|09:31 · 417 ← مدفوع / سمير / يدوي\n09:38 · طباعة الملصق\n09:44 · تحميل الطرد في الشاحنة 6\n11:00 · لا تسجيل للتسليم.'],
['Samir · voice note|Samir · vocal|تسجيل سمير','10:21 · “I saw 36,000 come in before the van left. I think it was R82. I checked the amount, not the order.”|10:21 · « J’ai vu arriver 36 000 avant le départ. R82, je crois. J’ai vérifié le montant, pas la commande. »|10:21 · «شفت 36 ألف دخلت قبل ما تروح الشاحنة. نظن R82. شفت المبلغ وما شفتش رقم الطلب.»'],
['Invoice 471|Facture 471|فاتورة 471','08:40 · S. Belaid / 471\n9 × 4 000 DA · paid in full by R28. Collection tomorrow.|08:40 · S. Belaid / 471\n9 × 4 000 DA · réglé intégralement par R28. Retrait demain.|08:40 · س. بلعيد / 471\n9 × 4 000 دج · سُدّدت بالكامل عبر R28. الاستلام غدًا.'],
['Courier · radio|Transporteur · radio|اتصال الناقل','10:56 · Van 6\nDelivery at 11:15. Hold available until 11:10. Outbound fee 900 DA already charged. Return adds 600 DA. Holding is free.|10:56 · Fourgon 6\nLivraison à 11:15. Blocage possible jusqu’à 11:10. Aller déjà facturé 900 DA. Retour en supplément 600 DA. Blocage gratuit.|10:56 · الشاحنة 6\nالتسليم 11:15. يمكن التعليق حتى 11:10 مجانًا. خُصم 900 دج للنقل. الإرجاع يضيف 600 دج.'],
['Warehouse|Entrepôt|المخزن','417 · Stock cost 2 100 DA per unit. Returned units can be resold at full price. No restocking fee.|417 · Coût unitaire 2 100 DA. Les articles retournés sont revendables au prix initial. Aucun frais de remise en stock.|417 · تكلفة القطعة 2 100 دج. يمكن إعادة بيع المرتجع بسعره الكامل دون رسوم تخزين.'],
['Staff chat|Groupe interne|مجموعة الموظفين','09:52 · “The printer keeps duplicating labels.”\n10:02 · “Only on van 2. Fixed.”|09:52 · « L’imprimante sort les étiquettes en double. »\n10:02 · « Seulement pour le fourgon 2. Réglé. »|09:52 · «الطابعة تكرر الملصقات.»\n10:02 · «فقط للشاحنة 2. تصلحت.»'],
['Workshop rules|Règles de l’atelier|قواعد الورشة','Match order ID and transfer reference before release. A deposit counts once. In this simulation a scheduled payment may still fail. Never infer intent from a mismatch.|Avant remise, rapprocher commande et référence du virement. Compter chaque acompte une fois. Dans ce jeu un virement programmé peut échouer. Une incohérence ne prouve pas une intention.|طابق رقم الطلب ومرجع التحويل قبل التسليم. احسب العربون مرة واحدة. في المحاكاة قد يفشل الدفع المجدول. الاختلاف لا يثبت النية.']];
const fresh=()=>({name:'',pet:'',path:0,step:0,seen:[],pins:[],order:[],doc:0,notes:'',answers:{},exam:null,decision:null});
let reward=0;
let s=fresh(),warning=false,feedback='',panel=0,shared=null;
try{const data=JSON.parse(localStorage.getItem(key));if(data?.answers && Number.isInteger(data.step)&&data.step>=0&&data.step<=5)s=data}
catch{warning=true}
panel=s.name&&s.pet?Math.min(6,s.step+1):0;
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{warning=true}}
function snapshot(){return [1,s.name,s.pet,s.path,s.step]}
function decode(){
  shared=null;
  if(!location.hash.startsWith('#p='))return;
  try{
    const [v,name,pet,path,step]=JSON.parse(decodeURIComponent(location.hash.slice(3)));
    if(v===1&&typeof name==='string'&&name.length<=40&&typeof pet==='string'&&pet.length<=20&&[0,1,2].includes(path)&&[1,2,3,4,5].includes(step)) shared={name,pet,path,step};
  }catch{}
}
decode();
function pet(p){
  const n=p.step,c=['#80f3cc','#9eaaff','#ffac64'][p.path];
  return `<div class="pet"><svg viewBox="0 0 52 48" aria-hidden="true" shape-rendering="crispEdges">
  <ellipse cx="25" cy="44" rx="21" ry="2" fill="#080e19"/>
  <path class="tail" d="M33 38h8V27h4v-6h-5v-4h9v13h-4v11H33" fill="#090e1c" stroke="${c}"/>
  <path fill="#090e1c" stroke="${c}" d="M9 8h4l7 6h9l7-6h3v18l-5 5 3 11h-9v-3h-6v3h-9l2-11-6-5Z"/>
  <path fill="#f38a87" d="M12 12v5h5M36 12v5h-5"/>
  <path class="eye" fill="#ffcd57" d="M14 20h7v4h-5zM34 20h-7v4h5z"/>
  <path fill="#ff6861" d="M16 30h17v3H16zM22 26h4l-2 2z"/>
  ${n>=1?'<path fill="#ffc360" d="M22 32h4v4h-4z"/>':''}
  ${n>=2?['<path fill="none" stroke="#81f3cd" d="M12 19h10v7H12zM22 21h5"/>','<path fill="#9eaaff" d="M8 17h32v3H8zM36 19h5v7h-5z"/>','<path fill="#ffac64" d="M15 31 6 42h7l4-11M32 31l10 11h-6z"/>'][p.path]:''}
  ${n>=4?'<path fill="'+c+'" d="M18 11V4l4 3 3-6 3 6 4-3v7Z"/>':''}
  ${n===5?'<path fill="#ffdc80" d="m5 3 1 4 4 1-4 1-1 4-1-4-4-1 4-1zm40 0 1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>':''}
  </svg><div><small>${t(paths[p.path])} · ${n+1}</small><h3><bdi>${esc(p.pet||'…')}</bdi></h3>${n*100} XP · ${n}/5<i><b style="width:${n*20}%"></b></i></div></div>`;
}
const btn=(action,label,cls='',extra='')=>`<button type="button" data-act="${action}" class="${cls}" ${extra}>${label}</button>`;
const choice=(action,label,on)=>btn(action,label,'','aria-pressed="'+on+'"');
const field=(id,label,v='',max=40)=>`<label>${t(label)}<input data-id="${id}" maxlength="${max}" dir="auto" value="${esc(v)}"></label>`;
const area=(id,label,v)=>`<label>${t(label)}<textarea dir="auto" data-id="${id}" maxlength="2400">${esc(v||'')}</textarea></label>`;
const pick=(id,label,options)=>`<label>${t(label)}<select data-id="${id}"><option value="">—</option>${options.map((x,i)=>`<option value="${i}" ${s.answers[id]===String(i)?'selected':''}>${t(x)}</option>`).join('')}</select></label>`;
const amount=(id,label)=>field(id,label,s.answers[id],12).replace('<input','<input inputmode="numeric"');
const note=str=>`<p class="notice">${t(str)}</p>`;
const hint=str=>`<details><summary>${t('Kūro · field notes|Kūro · méthode|كورو · ملاحظات')}</summary><p>${t(str)}</p></details>`;
const done=()=>btn('next',t('Continue →|Continuer →|متابعة ←'),'go');
const submit=()=>panel<=s.step?done():btn('check',t('Submit findings|Valider|تأكيد النتائج'),'go');
const code=i=>String.fromCharCode(65+i);
function intake(){
  return `<h2>${t('The van has already left.|Le fourgon est déjà parti.|غادرت الشاحنة بالفعل.')}</h2>
  <p>${t('Bordj Bou Arréridj, 11:00. A customer says order 417 is paid. Samir agrees. The owner cannot find 48,000 DA in the ledger. You have one radio call before delivery. Time advances only when you choose.|Bordj Bou Arréridj, 11 h. Le client dit avoir payé la commande 417. Samir confirme. Le patron ne retrouve pas les 48 000 DA. Un seul appel avant la livraison. Le temps avance à chaque décision.|برج بوعريريج، الساعة 11:00. يؤكد الزبون وسمير دفع الطلب 417. لم يجد صاحب المتجر مبلغ 48 ألف دج في السجل. لديك اتصال واحد قبل التسليم. الوقت يتقدم بالقرار فقط.')}</p>
  <p class="dim">${t('Simulation · Inspect the files, reconstruct events and defend your decision. Each skill adds 100 XP once. Your companion changes as you progress.|Simulation · Inspectez les pièces, reconstituez les faits et défendez votre décision. Chaque compétence rapporte 100 XP une seule fois. Votre compagnon évolue.|محاكاة · افحص الأدلة ورتّب الوقائع وبرّر قرارك. كل مهارة تمنحك 100 نقطة مرة واحدة ويتطور رفيقك.')}</p>
  ${field('name','Passport alias|Pseudo du passeport|اسم الجواز المستعار',s.name)}
  ${field('pet','Name your companion|Nom du compagnon|اسم رفيقك',s.pet,20)}
  <div class="row">${paths.map((x,i)=>choice('path'+i,t(x),s.path===i)).join('')}</div>
  <p class="dim">${t('Choose your gear at level 3. All paths earn the same skills.|Votre choix détermine l’équipement au niveau 3. Mêmes compétences pour tous.|اختيارك يحدد العتاد في المستوى الثالث. المهارات واحدة للجميع.')}</p>
  ${btn('begin',t('Open file 417|Ouvrir le dossier 417|فتح الملف 417'),'go')}`;
}
function evidence(){
  const i=s.doc;
  return `<h2>${t('Which two orders overlap?|Quelles commandes se croisent ?|ما الطلبان المتداخلان؟')}</h2>
  <p>${t('Read the ten files. Pin exactly three original records that establish the price of 417, the credits received and who owns the matching amount.|Lisez les dix pièces. Épinglez trois originaux établissant le prix de 417, les crédits reçus et le destinataire du montant identique.|اقرأ الملفات العشرة. ثبّت ثلاث وثائق أصلية تحدد سعر 417 والدفعات المستلمة ولأي طلب يعود المبلغ المطابق.')}</p>
  <div class="files">${docs.map(([x],j)=>choice('doc'+j,`<small>${code(j)} ${s.seen.includes(j)?'✓':''} ${s.pins.includes(j)?'◆':''}</small>${t(x)}`,i===j)).join('')}</div>
  <article class="paper"><small>№ ${code(i)} / ${t(docs[i][0])}</small><p>${t(docs[i][1])}</p>
  ${btn('pin',t(s.pins.includes(i)?'Unpin|Détacher|إلغاء التثبيت':'◆ Pin|◆ Épingler|◆ تثبيت'))}</article>
  <div class="row">${submit()} <strong>${s.seen.length}/10 · ◆ ${s.pins.map(code).join(' ')}</strong></div>
  ${hint('A statement describes what someone believes. A posted entry identifies what the shop recorded. Look for an independent document tying it to an order.|Un témoignage décrit une conviction. Une écriture indique ce que le magasin a enregistré. Cherchez une pièce indépendante qui la relie à une commande.|الشهادة تنقل اعتقادًا. القيد يبيّن ما سجله المتجر. ابحث عن وثيقة مستقلة تربطه بطلب.')}`;
}
const events=['Parcel loaded|Chargement|تحميل الطرد','Deposit posted|Acompte crédité|تقييد العربون','Order marked paid|Statut payé|تغيير الحالة إلى مدفوع','Customer message|Message client|رسالة الزبون','36 000 DA posted|Crédit de 36 000 DA|تقييد 36 ألف دج'];
function timeline(){
  return `<h2>${t('What happened first?|Dans quel ordre ?|ماذا حدث أولًا؟')}</h2><p>${t('Select events from earliest to latest. Tap a placed event to remove it.|Sélectionnez les faits du plus ancien au plus récent. Touchez un fait placé pour le retirer.|رتّب من الأقدم إلى الأحدث. اضغط على الحدث المرتب لإزالته.')}</p>
  <div class="row">${events.map((x,i)=>s.order.includes(i)?'':btn('event'+i,t(x))).join('')}</div>
  <article class="paper"><ol>${s.order.map(i=>'<li>'+btn('event'+i,t(events[i]))+'</li>').join('')||'—'}</ol></article>
  ${pick('ref','Which reference was actually credited today for 36 000?|Quelle référence correspond aux 36 000 crédités ce jour ?|ما مرجع دفعة اليوم البالغة 36 ألفًا؟',['R82','A11','R28','C14'])}
  ${submit()}${hint('Compare dates before hours. A label being printed does not mean the parcel left.|Comparez les dates avant les heures. Imprimer une étiquette ne signifie pas expédier.|قارن التواريخ قبل الساعات. طباعة الملصق لا تعني خروج الطرد.')}`;
}
function accounts(){
  return `<h2>${t('How much is actually missing?|Combien manque-t-il vraiment ?|ما المبلغ الناقص فعلًا؟')}</h2>
  <p>${t('Use whole DA at 11:00. Model two separate outcomes. In the first the goods are returned. In the second they are delivered and no further payment arrives. Keep the deposit in the second scenario.|En DA entiers à 11 h. Comparez deux scénarios. Colis retourné, puis colis livré sans autre règlement. Dans le deuxième cas, l’acompte reste acquis.|بالدينار عند 11:00. قارن حالتين منفصلتين. الأولى إرجاع الطرد. الثانية تسليمه دون دفعة أخرى مع الاحتفاظ بالعربون.')}</p>
  ${amount('due','417 · outstanding balance|417 · solde dû|417 · المتبقي')}
  ${amount('other','471 · outstanding balance|471 · solde dû|471 · المتبقي')}
  ${amount('return','Total transport if returned|Transport total en cas de retour|إجمالي النقل عند الإرجاع')}
  ${amount('loss','If delivered · net cost out of pocket, excluding lost margin|Si livré · perte nette au coût, hors marge espérée|عند التسليم · صافي الخسارة بالتكلفة دون الربح المتوقع')}
  ${submit()}${hint('Receivable = price − posted payments for that order. Net cost exposure = units × cost + incurred shipping − retained payments. A return saves stock but costs another trip.|Créance = prix − paiements affectés. Perte au coût = quantité × coût + transport engagé − paiements conservés. Un retour récupère le stock mais ajoute un trajet.|الدين = السعر ناقص دفعات الطلب. صافي الخسارة = الكمية × التكلفة + النقل المدفوع − المقبوض المحتفظ به. الإرجاع يعيد المخزون ويضيف رحلة.')}`;
}
const outcomes=[
'11:15 · Delivered. At 14:00 R82 fails. The shop has a 36 000 DA receivable and 14 100 DA in uncovered costs. Try another response.|11:15 · Livré. À 14 h R82 échoue. Créance de 36 000 DA et coûts non couverts de 14 100 DA. Essayez une autre décision.|11:15 · تم التسليم. فشل R82 في الثانية. بقي دين 36 ألف دج وتكلفة غير مغطاة 14 100 دج. جرّب قرارًا آخر.',
'11:08 · Held. At 14:00 R82 fails. The parcel stays safe. Request a new payment and release only after matching the credit.|11:08 · Bloqué. À 14 h R82 échoue. Colis en sécurité. Demandez un nouveau règlement puis vérifiez le crédit avant remise.|11:08 · عُلّق التسليم. فشل R82 في الثانية. الطرد محفوظ. اطلب دفعًا جديدًا وطابق القيد قبل التسليم.',
'11:08 · Returned immediately. The shop spends 600 DA extra before the scheduled payment can clear. Can you preserve both options?|11:08 · Retour immédiat. 600 DA de plus avant l’échéance du virement. Comment préserver les deux options ?|11:08 · إرجاع فوري. دفع المتجر 600 دج إضافية قبل موعد التحويل. كيف تحافظ على الخيارين؟'];
function verdict(){
  return `<h2>${t('One call to van 6|Un appel au fourgon 6|اتصال واحد بالشاحنة 6')}</h2>
  <p>${t('Protect the stock and minimize avoidable fees. Choose at 11:08.|Protégez le stock en évitant les frais inutiles. Décidez à 11:08.|احمِ المخزون وتجنب التكاليف الزائدة. قرّر عند 11:08.')}</p>
  <div class="row">${['Deliver|Livrer|تسليم','Hold|Bloquer|تعليق','Return|Renvoyer|إرجاع'].map((x,i)=>choice('call'+i,t(x),s.decision===i)).join('')}</div>
  ${s.decision===null?'':note(outcomes[s.decision])}
  ${pick('cause','What can you establish?|Que pouvez-vous établir ?|ما الذي يمكنك إثباته؟',['Deliberate fraud|Fraude délibérée|احتيال متعمد','Credit matched by amount alone|Rapprochement par montant seul|مطابقة بالمبلغ فقط','Duplicate parcel|Double envoi|طرد مكرر'])}
  ${pick('rule','New release rule|Nouvelle règle de remise|قاعدة التسليم الجديدة',['Require two screenshots|Exiger deux captures|طلب صورتين','Trust the dispatch flag|Se fier au statut|الاعتماد على الحالة','Match posted credit, reference and order balance|Rapprocher crédit, référence et solde de commande|مطابقة القيد والمرجع ورصيد الطلب'])}
  ${area('report','Write a handoff. Cite the two conflicting transfer IDs, amount outstanding and two exhibit letters in brackets, e.g. [A]. Explain your next action. Text is yours to review. Only cited facts and choices are checked.|Rédigez une relève. Citez les deux références contradictoires, le solde et deux pièces entre crochets, ex. [A]. Expliquez la suite. Seuls les faits cités et choix sont contrôlés. Relisez le texte.|اكتب تقريرًا يشرح الإجراء التالي. اذكر مرجعي التحويل المتعارضين والمبلغ المتبقي ورمزي وثيقتين بين قوسين مثل [A]. راجع النص بنفسك. يتم فحص الحقائق المذكورة والاختيارات فقط.',s.answers.report)}
  ${submit()}`;
}
function newExam(){
  const rand=n=>1+Math.floor(Math.random()*n);
  s.exam=[(rand(25)+30)*1000,rand(8)*1000,rand(9)*500,rand(5)*100,Math.floor(Math.random()*3)*1000];
  for(const k of ['balance','net','release'])delete s.answers[k];
}
function exam(){
  const [price,deposit,discount,fee,short]=s.exam;
  const posted=price-deposit-discount;
  return `<h2>${t('A different shift|Une autre équipe|مناوبة أخرى')}</h2>
  <article class="paper"><small>№ 503 / 530</small>
  <p>${t('503 · price|503 · prix|503 · السعر')} ${price} DA
  ${t('Approved discount|Remise validée|خصم معتمد')} −${discount} DA
  ${t('Deposit already received|Acompte reçu|عربون مستلم')} +${deposit} DA
  530 / F04 · +${posted} DA
  503 / F40 · +${posted-short} DA
  ${t('Both transfers posted. Merchant pays the processing fee on F40 only. The fee does not reduce customer credit.|Deux virements comptabilisés. Le commerçant paie les frais sur F40 uniquement. Ils ne réduisent pas le crédit du client.|قُيّد التحويلان. المتجر يتحمل رسوم F40 فقط. لا تنقص الرسوم من دفعة الزبون.')} −${fee} DA</p></article>
  ${amount('balance','503 · outstanding balance|503 · reste dû|503 · المتبقي')}
  ${amount('net','503 · total cash retained including deposit after fees|503 · net encaissé, acompte inclus, après frais|503 · صافي المقبوض بعد الرسوم مع العربون')}
  ${pick('release','Dispatch?|Expédier ?|هل ترسل؟',['Yes, fully settled|Oui, solde réglé|نعم، سُدّد بالكامل','Hold for missing principal|Attendre le solde dû|انتظار المبلغ المتبقي','Refund F04|Rembourser F04|ردّ F04'])}
  ${submit()}`;
}
const badgeList=p=>badges.map(([icon,title,desc],i)=>`<div class="badge ${i<p.step?'':'lock'}"><b>${i<p.step?icon:'◇'}</b><span>${t(title)}<br><span class="dim">${t(desc)}</span></span></div>`).join('');
function passport(p){
  return `<section class="pass"><strong dir="ltr">NUMEDIA LABS / LANTERNE 01</strong>
  <h2><bdi>${esc(p.name)}</bdi></h2>${pet(p)}
  <h3>${t('The Missing 48,000 DA|Les 48 000 DA disparus|لغز الـ 48 ألف دج')}</h3>
  <p>${t('Simulated order investigation · self-reported progress, locally scored. Identity and written reasoning unverified.|Enquête simulée · progression déclarée, score local. Identité et raisonnement écrit non vérifiés.|تحقيق محاكى · تقدم مصرّح به وتقييم محلي. لم يتم التحقق من الهوية أو الاستدلال المكتوب.')}</p>
  ${badgeList(p)}
  <div class="noprint">${shared?'':note('Sharing includes alias, pet, path and badge progress only. Anyone with the link can read or modify the snapshot.|Le partage contient pseudo, compagnon, voie et progression uniquement. Toute personne ayant le lien peut lire ou modifier la copie.|المشاركة تضم الاسم المستعار والرفيق والمسار والتقدم فقط. يمكن لأي حامل للرابط قراءة النسخة وتعديلها.')}
  <div class="row">${btn('print',t('Print / PDF|Imprimer / PDF|طباعة / PDF'),'go')}
  ${shared?'':btn('export',t('Save passport|Enregistrer le passeport|حفظ الجواز'))}
  ${shared?btn('home',t('Play|Jouer|العب')):location.protocol==='file:'?t('Offline · share the PDF|Hors ligne · partagez le PDF|دون اتصال · شارك ملف PDF'):btn('share',t('Copy link|Copier le lien|نسخ الرابط'))}</div><div id="link"></div></div></section>`;
}
function check(){
  const a=s.answers,eq=(id,v)=>num(a[id])===String(v);
  if(panel===1&&!(s.seen.length===10&&s.pins.slice().sort().join()==='0,2,5'))return 'Read all ten. Pin both invoices and the independent record of posted credits.|Lisez tout. Épinglez les deux factures et le relevé indépendant des crédits.|اقرأ الجميع. ثبّت الفاتورتين وسجل الدفعات المستقل.';
  if(panel===2&&(s.order.join()!=='1,3,4,2,0'||a.ref!=='2'))return 'Review B, C and D. Check the day and distinguish R28 from R82.|Revoyez B, C et D. Vérifiez le jour et distinguez R28 de R82.|راجع B وC وD. تحقق من اليوم وفرق بين R28 وR82.';
  if(panel===3){
    if(!eq('due',36000)||!eq('other',0))return 'Reassign the posted credits using their order IDs.|Réaffectez les crédits selon les numéros de commande.|وزّع الدفعات حسب رقم الطلب.';
    if(!eq('return',1500))return 'Count both legs of transport.|Comptez les deux trajets.|احسب رحلتي النقل.';
    if(!eq('loss',14100))return 'Use stock cost, outbound only and the retained deposit.|Utilisez le coût du stock, l’aller seul et l’acompte conservé.|استخدم تكلفة المخزون والذهاب فقط واطرح العربون.';
  }
  if(panel===4){
    if(s.decision!==1||a.cause!=='1'||a.rule!=='2')return 'Check the courier terms, Samir’s statement and release policy.|Revoyez les conditions, le vocal et la règle de remise.|راجع شروط الناقل وشهادة سمير وقاعدة التسليم.';
    const r=num(a.report||'').toUpperCase();
    if(!['[B]','[C]','R28','R82'].every(x=>r.includes(x))||!/(^|[^0-9])36000(?![0-9])/.test(r)||(a.report||'').trim().length<50)return 'Use at least 50 characters. Cite the chat and ledger in brackets, both IDs and the balance in digits.|50 caractères minimum. Citez chat et relevé entre crochets, les deux références et le solde en chiffres.|اكتب 50 حرفًا على الأقل. اذكر رمزي المحادثة والكشف بين قوسين والمرجعين والرصيد بالأرقام.';
    newExam();
  }
  if(panel===5&&(!eq('balance',s.exam[4])||!eq('net',s.exam[0]-s.exam[2]-s.exam[3]-s.exam[4])||a.release!==(s.exam[4]?'1':'0'))){
    newExam();return 'Audit failed. Reconcile another shift.|Échec du contrôle. Nouvelle équipe.|فشلت المراجعة. جرّب مناوبة جديدة.';
  }
  reward=panel;
  s.step=panel;
  panel++;
  return '';
}
function draw(){
  document.documentElement.lang=lang;
  document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  const title=t('The Missing 48,000 DA|Les 48 000 DA disparus|لغز الـ 48 ألف دج');
  document.title=title+' · Lanterne';
  const back=location.protocol==='file:'?'NUMEDIA LABS':'<a href="../../'+(lang==='fr'?'':lang+'/')+'hub/lanterne/saison-01.html#ep00">← LANTERNE / 01</a>';
  let html=`<header>${back}<div class="row">${langs.map((x,i)=>choice('lang'+i,['EN','FR','العربية'][i],lang===x)).join('')}</div></header>`;
  if(shared){main.innerHTML=html+passport(shared);return}
  html+=`<div class="banner"><div><strong dir="ltr">BBA / 11:00 &nbsp; • &nbsp; № 417</strong><h1>${title}</h1></div>${pet(s)}</div>
  <nav>${titles.map((x,i)=>btn('tab'+i,(i>0&&i<=s.step?'✓ ':'')+t(x),'','aria-pressed="'+(i===panel)+'" '+(i>0&&(!s.pet||!s.name||(i===6?s.step===0:i>s.step+1))?'disabled':''))).join('')}</nav>
  ${warning?note('Storage unavailable. Keep this tab open.|Stockage indisponible. Gardez cet onglet ouvert.|الحفظ غير متاح. أبقِ الصفحة مفتوحة.'):''}
  <div role="status">${reward?'<div class="unlock">'+badges[reward-1][0]+' '+t(badges[reward-1][1])+' · +100 XP · '+esc(s.pet)+' ↑ '+(reward+1)+'</div>':''}${feedback?note(feedback):''}</div>`;
  if(panel===6)html+=passport(s);
  else html+=`<div class="layout"><section><small>0${panel} / ${t(titles[panel])}</small>
  ${panel>0&&panel<=s.step?note('Completed · review only|Validé · lecture seule|اكتمل · للمراجعة فقط'):''}
  ${[intake,evidence,timeline,accounts,verdict,exam][panel]()}</section>
  <aside>${panel?area('notes','Private notebook|Carnet privé|دفتر خاص',s.notes):''}
  ${panel>=2&&panel<5?'<strong>'+t('Case files|Dossier|الملفات')+'</strong>'+docs.map(([x,y],i)=>'<details><summary>'+code(i)+' · '+t(x)+'</summary><p style="white-space:pre-line">'+t(y)+'</p></details>').join(''):''}
  <h3>${t('Skills|Compétences|المهارات')} · ${s.step}/5</h3>${badgeList(s)}</aside></div>`;
  main.innerHTML=html+`<details class="noprint"><summary>${t('Local save|Sauvegarde locale|حفظ محلي')}</summary>${btn('reset',t('Erase this run|Effacer la partie|مسح المحاولة'))}</details>`;
  if(panel&&panel<=s.step)main.querySelectorAll('section input,section select,section textarea,section button:not([data-act="next"]):not([data-act^="doc"])').forEach(e=>e.disabled=true);
}
main.addEventListener('input',e=>{
  const k=e.target.dataset.id;if(!k)return;
  if(['name','pet','notes'].includes(k))s[k]=e.target.value;
  else s.answers[k]=e.target.value;
  save();
});
function toggle(list,i){if(list.includes(i))list.splice(list.indexOf(i),1);else list.push(i)}
main.addEventListener('click',async e=>{
  const openFiles=Array.from(main.querySelectorAll('aside details'),d=>d.open);
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset.act,i=Number(a.match(/\d+$/)?.[0]),old=panel;
  feedback='';reward=0;
  if(a==='export'){
    // Export a script-free, portable card. Never embed storage or freeform case notes.
    const card=main.querySelector('.pass').cloneNode(true);
    card.querySelector('.noprint').remove();
    const css=Array.from(document.styleSheets[0].cssRules,rule=>rule.cssText).join('\n');
    const html=`<!doctype html><html lang="${lang}" dir="${document.documentElement.dir}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Numedia · 417</title><style>${css}</style><main>${card.outerHTML}</main></html>`;
    const a=document.createElement('a');
    a.download='Numedia-417.html';
    a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    return;
  }
  if(a==='print'){window.print();return}
  if(a==='home'){location.hash='';return}
  if(a==='share'){
    const url=location.origin+location.pathname+'?lang='+lang+'#p='+encodeURIComponent(JSON.stringify(snapshot()));
    const box=document.getElementById('link');
    try{await navigator.clipboard.writeText(url);box.textContent=t('Copied|Copié|تم النسخ')}
    catch{box.innerHTML='<input readonly aria-label="URL">';box.firstChild.value=url;box.firstChild.select()}
    return;
  }
  if(a.startsWith('lang'))lang=langs[i];
  if(a.startsWith('path'))s.path=i;
  if(a.startsWith('tab'))panel=i;
  if(a==='begin'){
    s.name=s.name.trim();s.pet=s.pet.trim();
    if(!s.name||!s.pet)feedback='Enter both names.|Indiquez les deux noms.|أدخل الاسمين.';
    else panel=Math.min(6,s.step+1);
  }
  if(a.startsWith('doc'))s.doc=i;
  if(a==='pin'){
    if(s.pins.length===3&&!s.pins.includes(s.doc))feedback='Unpin one first.|Détachez une pièce.|ألغِ تثبيت وثيقة أولًا.';
    else toggle(s.pins,s.doc);
  }
  if(a.startsWith('event'))toggle(s.order,i);
  if(a.startsWith('call'))s.decision=i;
  if(a==='next')panel++;
  if(a==='check'&&panel===s.step+1)feedback=check();
  if(a==='reset'&&confirm(t('Erase progress, badges and notes?|Effacer progression, badges et notes ?|مسح التقدم والشارات والملاحظات؟'))){s=fresh();panel=0}
  if(panel===1&&!s.seen.includes(s.doc))s.seen.push(s.doc);
  if(!shared)save();
  draw();
  if(panel===old)main.querySelectorAll('aside details').forEach((d,j)=>d.open=!!openFiles[j]);
  if(a.startsWith('doc')) main.querySelector('.paper')?.scrollIntoView({block:'nearest'});
  else if(panel!==old||feedback)main.querySelector(feedback?'[role=status]':'nav')?.scrollIntoView();
  else main.querySelector('[data-act="'+a+'"]')?.focus({preventScroll:true});
});
window.addEventListener('hashchange',()=>{decode();draw()});
if(panel===1&&!s.seen.includes(s.doc))s.seen.push(s.doc);
draw();
})();
