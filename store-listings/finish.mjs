// Everything besides the listing that Apple needs: build, age rating, countries, free price, copyright and reviewer notes.
// It never submits an app. What a person already chose (countries, a build) is kept.
import { readFileSync } from 'node:fs';
import { call, change, create, find, link, list } from './api.mjs';

const NONE = Object.fromEntries(['alcoholTobaccoOrDrugUseOrReferences', 'contests', 'gamblingSimulated', 'gunsOrOtherWeapons', 'horrorOrFearThemes', 'matureOrSuggestiveThemes', 'medicalOrTreatmentInformation', 'profanityOrCrudeHumor', 'sexualContentGraphicAndNudity', 'sexualContentOrNudity', 'violenceCartoonOrFantasy', 'violenceRealistic', 'violenceRealisticProlongedGraphicOrSadistic'].map((k) => [k, 'NONE']));
const NO = Object.fromEntries(['advertising', 'ageAssurance', 'datingAndRelationships', 'gambling', 'healthOrWellnessTopics', 'lootBox', 'messagingAndChat', 'parentalControls', 'sharedLocation', 'socialMedia', 'socialMediaAgeRestricted', 'unrestrictedWebAccess', 'userGeneratedContent'].map((k) => [k, false]));
const ADULT = { ageRatingOverrideV2: 'EIGHTEEN_PLUS' };
const SOME = 'INFREQUENT';
const AGE = {
  // The Prayer Wall is a feed of people's requests that others can answer. Prayers touch on grief, shame and temptation.
  sayhallelujah: { ...NONE, ...NO, userGeneratedContent: true, socialMedia: true, healthOrWellnessTopics: true, matureOrSuggestiveThemes: SOME },
  'morning-telos': { ...NONE, ...NO, ...ADULT },
  // The inbox shows comments and messages from other people.
  capybaroar: { ...NONE, ...NO, messagingAndChat: true },
  'punchy-mango': { ...NONE, ...NO, ...ADULT },
  // The same answers as the app's own setup file.
  libertino: { ...NONE, ...NO, ...ADULT, alcoholTobaccoOrDrugUseOrReferences: SOME, gunsOrOtherWeapons: SOME, horrorOrFearThemes: SOME, matureOrSuggestiveThemes: SOME, profanityOrCrudeHumor: SOME, violenceCartoonOrFantasy: SOME, violenceRealistic: SOME },
};
// SayHallelujah gets a new build first, so none is picked for it.
const NO_BUILD = ['sayhallelujah'];
const LEFT_OUT = ['CHN'];
const COPYRIGHT = '2027 Perceptric LLC';
const notes = JSON.parse(readFileSync(new URL('notes.json', import.meta.url)));
const out = new Map();

async function one(a) {
  const say = (m) => out.get(a.app).push(m);
  const app = (await list(`/v1/apps?filter[bundleId]=${a.bundle}&limit=10`)).find((x) => x.attributes.bundleId === a.bundle);
  const version = (await list(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=5`)).find((v) => v.attributes.appVersionState === 'PREPARE_FOR_SUBMISSION');
  const info = (await list(`/v1/apps/${app.id}/appInfos?limit=5`)).find((i) => i.attributes.state === 'PREPARE_FOR_SUBMISSION');
  if (!version || !info) throw new Error('nothing that can be edited');
  let bad = 0;
  const step = async (label, run) => { try { say(`  ok ${label}: ${await run()}`); } catch (e) { bad++; say(`  PROBLEM ${label}: ${e.message}`); } };
  await step('copyright', async () => { await change('appStoreVersions', version.id, { copyright: COPYRIGHT }); return COPYRIGHT; });
  await step('age rating', async () => {
    const age = await find(`/v1/appInfos/${info.id}/ageRatingDeclaration`);
    await change('ageRatingDeclarations', age.id, AGE[a.folder]);
    const now = (await find(`/v1/appInfos/${info.id}/ageRatingDeclaration`)).attributes;
    // Apple reads an old and a new spelling for the same answer.
    const wrong = Object.entries(AGE[a.folder]).filter(([k, v]) => String(now[k]).replace('_OR_MILD', '') !== String(v)).map(([k]) => `${k}=${now[k]}`);
    if (wrong.length) throw new Error(`not kept: ${wrong}`);
    return `${(await call('GET', `/v1/appInfos/${info.id}`)).data.attributes.appStoreAgeRating ?? 'rating not shown yet'}; empty: ${Object.keys(now).filter((k) => now[k] === null).join(', ') || 'none'}`;
  });
  await step('price', async () => {
    const prices = await find(`/v1/apps/${app.id}/appPriceSchedule`);
    const set = prices ? await call('GET', `/v1/appPriceSchedules/${prices.id}/manualPrices?include=appPricePoint&limit=50`).catch((e) => { if (e.status === 404) return { data: [] }; throw e; }) : { data: [] };
    if (set.data.length) {
      const paid = (set.included ?? []).map((p) => p.attributes.customerPrice).filter((p) => p !== undefined);
      if (paid.some((p) => Number(p) !== 0)) throw new Error(`it costs ${paid}`);
      return 'free already';
    }
    const free = (await list(`/v1/apps/${app.id}/appPricePoints?filter[territory]=USA&limit=200`)).find((p) => Number(p.attributes.customerPrice) === 0);
    const id = '${free}';
    await call('POST', '/v1/appPriceSchedules', {
      data: { type: 'appPriceSchedules', relationships: { app: link('apps', app.id), baseTerritory: link('territories', 'USA'), manualPrices: { data: [{ type: 'appPrices', id }] } } },
      included: [{ type: 'appPrices', id, attributes: { startDate: null }, relationships: { appPricePoint: link('appPricePoints', free.id) } }],
    });
    return 'set to free';
  });
  await step('countries', async () => {
    if (await find(`/v1/apps/${app.id}/appAvailabilityV2`)) return 'already chosen, kept';
    const places = (await list('/v1/territories?limit=200')).map(({ id }) => id);
    await call('POST', '/v2/appAvailabilities', {
      data: { type: 'appAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { app: link('apps', app.id), territoryAvailabilities: { data: places.map((id) => ({ type: 'territoryAvailabilities', id: `\${${id}}` })) } } },
      included: places.map((id) => ({ type: 'territoryAvailabilities', id: `\${${id}}`, attributes: { available: !LEFT_OUT.includes(id) }, relationships: { territory: link('territories', id) } })),
    });
    return `${places.length - LEFT_OUT.length} of ${places.length}, without mainland China`;
  });
  if (!NO_BUILD.includes(a.folder)) await step('build', async () => {
    const build = (await list(`/v1/builds?filter[app]=${app.id}&filter[preReleaseVersion.platform]=IOS&filter[expired]=false&filter[processingState]=VALID&include=preReleaseVersion&sort=-uploadedDate&limit=50`))[0];
    const number = (await find(`/v1/builds/${build.id}/preReleaseVersion`)).attributes.version;
    // Apple only takes a build with the page's own version number.
    if (number !== version.attributes.versionString) await change('appStoreVersions', version.id, { versionString: number });
    await change('appStoreVersions', version.id, null, { build: link('builds', build.id) });
    const now = await find(`/v1/appStoreVersions/${version.id}/build`);
    if (now?.id !== build.id) throw new Error('Apple did not keep it');
    return `${number} (${build.attributes.version})`;
  });
  await step('reviewer notes', async () => {
    const text = notes[a.folder];
    if (Buffer.byteLength(text) > 4000) throw new Error('too long');
    const detail = await find(`/v1/appStoreVersions/${version.id}/appStoreReviewDetail`);
    // REVIEW_CONTACT is First|Last|email|phone, from the same place as the key. It is never printed.
    const [contactFirstName, contactLastName, contactEmail, contactPhone] = (process.env.REVIEW_CONTACT ?? '').split('|').map((x) => x.trim());
    const who = contactPhone ? { contactFirstName, contactLastName, contactEmail, contactPhone } : {};
    if (detail?.attributes.notes === text && !contactPhone) return `already there, contact ${detail.attributes.contactPhone ? 'set' : 'still missing'}`;
    if (detail) await change('appStoreReviewDetails', detail.id, { notes: text, ...who });
    else await create('appStoreReviewDetails', { notes: text, ...who }, { appStoreVersion: link('appStoreVersions', version.id) });
    return `${Buffer.byteLength(text)} of 4000`;
  });
  if (bad) throw new Error(`${bad} not finished`);
}
const apps = JSON.parse(readFileSync(new URL('listings.json', import.meta.url)));
let bad = 0;
await Promise.all(apps.map(async (a) => { out.set(a.app, [`\n== ${a.app}`]); try { await one(a); } catch (e) { bad++; out.get(a.app).push(`  PROBLEM ${a.app}: ${e.message}`); } console.log(out.get(a.app).join('\n')); }));
console.log(`\n${apps.length - bad} of ${apps.length} fine`);
process.exit(bad ? 1 : 0);
