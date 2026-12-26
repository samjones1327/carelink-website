// Ontvangt een aanmelding van carelinkpgb.nl en stuurt die naar de mailbox van CareLink.
// Een zorgverlener krijgt daarna zelf een mail met wat er nog mist.
// Instellen in Vercel (Settings > Environment Variables): MAIL_USER en MAIL_PASS. Nooit in de code zetten.
const nodemailer = require('nodemailer');
const { bericht, aanvulling, naarZorg, LAB } = require('./_bericht.js');
const { cijf } = require('./_compleet.js');

const codeV = v => (/^[A-Z]{2,10}\d{3}$/.test(v || '') ? v : '');
const schoon = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const nummer = (v, n) => (cijf(v).length === n ? cijf(v) : '');
const kies = (v, l) => (typeof v === 'string' && Object.hasOwn(l, v) ? v : '');
const teller = new Map(); // rem tegen misbruik: hoogstens zoveel keer per zoveel minuten
const teVeel = (wie, max, minuten) => {
  const nu = Date.now(), t = (teller.get(wie) || []).filter(x => nu - x < minuten * 60000);
  t.push(nu); teller.set(wie, t);
  if (teller.size > 5000) { // heel veel afzenders tegelijk is een aanval: ruim op wat oud is, en is het dan nog vol, dan gaat de deur even dicht
    for (const [k, l] of teller) if (nu - l.at(-1) > (k.startsWith('naar ') ? 86400000 : 3600000)) teller.delete(k);
    if (teller.size > 5000) { teller.delete(wie); return true; }
  }
  return t.length > max;
};
// één gewoon adres, zonder tekens waarmee je er een groep van maakt. a+1@ en a+2@ zijn voor de rem dezelfde persoon
const ADRES = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const persoon = v => { const [a, d] = v.replace(/\+[^@]*@/, '@').split('@'); return /^g(oogle)?mail\.com$/.test(d) ? a.replace(/\./g, '') + '@gmail.com' : a + '@' + d; };
// alleen een echte pdf, jpg of png, en samen niet groter dan 3 MB
const GROOT = 3145728, NAAM = { dip: 'diploma', sch: 'bewijs-van-school', afl: 'aftekenlijst-adl' };
const bestand = (d, naam) => {
  if (!d || typeof d.data !== 'string' || d.data.length > 4300000) return null;
  const b = Buffer.from(d.data, 'base64'), k = b.subarray(0, 4).toString('latin1');
  const e = k === '%PDF' ? 'pdf' : k.startsWith('\u00ff\u00d8\u00ff') ? 'jpg' : k === '\u0089PNG' ? 'png' : '';
  return e && b.length <= GROOT ? { filename: naam + '.' + e, content: b, contentType: { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png' }[e] } : null;
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ fout: 'methode' });
  let van = '';
  try { van = new URL(req.headers.origin || '').host; } catch {}
  if (!van || van !== req.headers.host) return res.status(403).json({ fout: 'herkomst' });

  let b;
  try { b = req.body && typeof req.body === 'object' ? req.body : {}; } catch { return res.status(400).json({ fout: 'onleesbaar' }); }
  if (b.website) return res.status(200).json({ ok: true }); // ingevuld door een robot: stil negeren
  if (teVeel('ip ' + (String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'onbekend'), 8, 10)) return res.status(429).json({ fout: 'te veel' });

  const zorg = b.soort === 'zorg', meer = zorg && b.meer && typeof b.meer === 'object' ? b.meer : null, B = {};
  if (meer) for (const k of Object.keys(NAAM)) if (meer[k]) B[k] = bestand(meer[k], NAAM[k]);
  const bijlagen = Object.values(B);
  if (bijlagen.includes(null) || bijlagen.reduce((n, x) => n + x.content.length, 0) > GROOT) return res.status(400).json({ fout: 'bestand' });
  const m = {
    soort: zorg ? 'zorg' : b.soort === 'hulp' ? 'hulp' : '',
    naam: schoon(b.naam, 80), tel: schoon(b.tel, 25), mail: schoon(b.mail, 120).toLowerCase(),
    pc: (schoon(b.pc, 10).match(/^[1-9]\d{3}/) || [''])[0],
    via: /^[a-z0-9-]{1,20}$/.test(b.via || '') ? b.via : '',
    huisregels: zorg && b.huisregels === true, mailen: b.mailen === true, code: zorg ? codeV(b.code) : '', mijn: zorg ? codeV(b.mijn) : '',
    id: zorg && /^[A-Z2-9]{8}$/.test(b.id || '') ? b.id : '',
    site: /^[a-z0-9-]+\.vercel\.app$/.test(van) ? 'https://' + van : '', // testversie: de link in de mail blijft dan bij de test
    antwoorden: b.antwoorden && typeof b.antwoorden === 'object' ? b.antwoorden : {},
  };
  if (meer) {
    m.antwoorden = { n: kies(m.antwoorden.n, LAB.n), opl: kies(m.antwoorden.opl, LAB.opl), zzp: kies(m.antwoorden.zzp, LAB.zzp), w: Array.isArray(m.antwoorden.w) ? m.antwoorden.w.filter(x => typeof x === 'string').slice(0, 5) : [] };
    m.meer = {
      dip: B.dip ? 1 : 0, sch: B.sch ? 1 : 0, afl: B.afl ? 1 : 0, kvk: nummer(meer.kvk, 8), agb: nummer(meer.agb, 8), big: nummer(meer.big, 11),
      vog: ['ja', 'aan'].includes(meer.vog) ? meer.vog : '', ver: meer.ver === true, kla: meer.kla === true, mel: meer.mel === true,
      ref: (Array.isArray(meer.ref) ? meer.ref : []).slice(0, 2).map(x => [schoon(x?.[0], 60), schoon(x?.[1], 25)]),
    };
  }
  // een zorgstudent is 18 of ouder, minstens 6 maanden bezig en heeft al ADL gedaan. Anders bewaren we niets
  const a = m.antwoorden, stu = zorg && !meer && a.n === 'In opleiding' ? !!(kies(a.oud, LAB.oud) && kies(a.lang, LAB.lang) && kies(a.adl, LAB.adl)) : true;
  const mailGoed = ADRES.test(m.mail);
  const goed = stu && m.soort && m.naam.length > 1 && (m.mail ? mailGoed : m.soort === 'hulp')
    && (meer ? m.id : /^\+?\d{9,15}$/.test(m.tel.replace(/[\s().-]/g, '')) && m.pc && b.akkoord === true && (!zorg || m.huisregels));
  if (!goed) return res.status(400).json({ fout: 'onvolledig' });

  const { MAIL_USER, MAIL_PASS, MAIL_NAAR, MAIL_HOST = 'smtp.transip.email', MAIL_PORT = '465' } = process.env;
  if (!MAIL_USER || !MAIL_PASS) { console.error('MAIL_USER of MAIL_PASS ontbreekt'); return res.status(500).json({ fout: 'instelling' }); }
  const { onderwerp, tekst } = meer ? aanvulling(m) : bericht(m), poort = Number(MAIL_PORT);
  const post = nodemailer.createTransport({
    host: MAIL_HOST, port: poort, secure: poort === 465, requireTLS: poort === 587,
    auth: { user: MAIL_USER, pass: MAIL_PASS }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
  });
  try {
    await post.sendMail({ from: { name: 'CareLink aanmelding', address: MAIL_USER }, to: MAIL_NAAR || MAIL_USER, replyTo: m.mail || undefined, subject: onderwerp, text: tekst, attachments: bijlagen });
  } catch (e) {
    console.error('Mail versturen mislukt:', e.code || e.message); // geen persoonsgegevens in het logboek
    return res.status(502).json({ fout: 'mail' });
  }
  // de zorgverlener hoort wat er nog mist. Lukt dit niet, dan is de aanmelding zelf wel binnen.
  // Hoogstens 4 mails per dag naar hetzelfde adres en 60 per uur in totaal, zodat niemand hier spam mee kan sturen
  if (zorg && m.id && !teVeel('naar ' + persoon(m.mail), 4, 1440) && !teVeel('alle mails', 60, 60)) {
    const z = naarZorg(m);
    try { await post.sendMail({ from: { name: 'CareLink', address: MAIL_USER }, to: m.mail, subject: z.onderwerp, text: z.tekst }); }
    catch (e) { console.error('Mail aan zorgverlener mislukt:', e.code || e.message); }
  }
  return res.status(200).json({ ok: true });
};
