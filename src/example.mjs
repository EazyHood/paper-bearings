// Reproducible walkthroughs. Every observation is fictional. These codes
// belong only to the examples, not to notes made in the workshop.
import * as F from './letters.mjs';
import * as H from './harbour.mjs';

export function walkthrough(language='en'){
 const es=language==='es';
 const chart=[2,6,4],goal=3;
 const one=F.start({chart,goal,piece:'boat',words:es?'Al lado de los pinos.':'Next to the pines.'});
 one.rounds[0].note.key=es?'aec10f020211003304070006':'aec10f010111003304070006';
 const note=F.exchange(one);
 const reply=F.replyFor(note,{pick:3,other:5,excerpt:[0,es?2:1],familiar:'new',
  comment:es?'Elegí el lado del faro. El otro lado de los pinos también parecía posible.':'I chose the side with the lighthouse. The other side of the pines seemed possible too.'});
 const marked=F.attach(one,reply);
 const two=F.revise(marked,es?'Usa la fila de los pinos y la columna del faro.':'Use the row of the pines and the column of the lighthouse.');
 two.rounds[1].note.key=es?'bed21f020211003304070006':'bed21f010111003304070006';
 const revision=F.exchange(two);
 const second=F.replyFor(revision,{pick:3,other:null,excerpt:[es?7:8,H.wordRanges(revision.words).length-1],familiar:'new',
  comment:es?'Seguí la fila desde los pinos hasta quedar debajo del faro.':'I traced the row from the pines until I was below the lighthouse.'});
 const finished=F.attach(two,second);
 return {one,note,reply,marked,two,revision,second,finished};
}
