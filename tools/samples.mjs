import * as F from '../src/letters.mjs';
import * as W from '../src/workshop.mjs';
import {walkthrough} from '../src/example.mjs';
export {walkthrough};

export function sampleFiles(language){
 const {one,note,reply,two,revision,second,finished}=walkthrough(language);
 return Object.fromEntries([one,note,reply,two,revision,second,finished].map((x,i)=>
 [(i===6?'worked-example-':'')+W.filename(x),F.encode(x)]));
}