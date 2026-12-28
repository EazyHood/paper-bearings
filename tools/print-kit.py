"""Produce classroom sheets using the app's chart transforms and vector art.
Python 3.11+ with tools/print-requirements.txt and an existing npm ci.
No browser, external font services, photos or student records are needed.
"""
from pathlib import Path
from io import BytesIO
import subprocess,json
from functools import lru_cache
from fontTools.ttLib import TTFont as FontSource
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.graphics import renderPDF
from svglib.svglib import svg2rlg
from pypdf import PdfReader

root=Path(__file__).resolve().parent.parent
data=json.loads(subprocess.check_output(['node','tools/kit-source.mjs'],cwd=root))
W,H=612,792
ink='#102f41'
sea='#0a615f'
dark='#0c424f'
muted='#415c60'
red='#a43721'
sun='#ffd080'
gold='#a0692a'
cream='#fff7df'
aqua='#dfefed'
pale='#edf7f4'
line='#a0b8b4'
white='#ffffff'
navy='#103747'
fonts=['H','B','F','I']

def font(key,name,weight,face='normal'):
    f=root/'node_modules'/'@fontsource-variable'/name/'files'/f'{name}-latin-wght-{face}.woff2'
    src=FontSource(str(f),recalcTimestamp=False)
    reg=instantiateVariableFont(src,{'wght':weight},inplace=False)
    reg.flavor=None
    reg.recalcTimestamp=False
    buf=BytesIO()
    reg.save(buf)
    buf.seek(0)
    face=TTFont(key,buf)
    # The two static weights from the same variable file share a family.
    # Give each subset a distinct face in the PDF registry.
    face.face.name+=('-W'+str(weight)).encode('ascii')
    pdfmetrics.registerFont(face)
font('H','hanken-grotesk',450)
font('B','hanken-grotesk',710)
font('F','fraunces',640)
font('I','fraunces',480,'italic')
covered=[]
def T(en,es):
    return es if language=='es' else en

def color(k):
    return HexColor(k)
def rect(x,y,w,h,bg='',r=0,stroke='',s=1):
    if bg:c.setFillColor(color(bg))
    if stroke:c.setStrokeColor(color(stroke))
    c.setLineWidth(s)
    c.roundRect(x,H-y-h,w,h,r,stroke=int(bool(stroke)),fill=int(bool(bg)))
def circle(x,y,r,bg='',stroke='',s=1):
    if bg:c.setFillColor(color(bg))
    if stroke:c.setStrokeColor(color(stroke))
    c.setLineWidth(s)
    c.circle(x,H-y,r,stroke=int(bool(stroke)),fill=int(bool(bg)))
def rule(x,y,a,b,col=line,w=.65,dash=None):
    c.setLineWidth(w);c.setStrokeColor(color(col));c.setDash(dash or [])
    c.line(x,H-y,a,H-b);c.setDash()
def writing(x,y,w,n=3,gap=20):
    for i in range(n):rule(x,y+gap*i,x+w,y+gap*i,muted,.65)
def sep(y):
    rule(20,y,W-20,y,muted,.85,[4,3])
    for x,dx in ((17,6),(W-17,-6)):
        rule(x,y-4,x+dx,y,muted);rule(x,y+4,x+dx,y,muted)
def block(x,y,t,font='H',size=12,col=ink,w=540,lead=None,limit=20,align='left'):
    lead=lead or size*1.28
    lines=[]
    width=lambda txt:pdfmetrics.stringWidth(txt,font,size)
    for row in t.split('\n'):
        cur=''
        for word in row.split():
            s=(cur+' '+word).strip()
            if cur and width(s)>w:
                lines.append(cur)
                cur=word
            else:cur=s
        lines.append(cur)
    assert len(lines)<=limit,(language,c.getPageNumber(),t,lines,w,size,limit)
    c.setFillColor(color(col));c.setFont(font,size)
    for i,row in enumerate(lines):
        z=x+(w-width(row))*{'left':0,'center':.5,'right':1}[align]
        top=y+i*lead
        assert z>=17 and z+width(row)<W-16 and width(row)<=w+.05 and top>=15 and top+size<782,(t,z,top,width(row),w)
        c.drawString(z,H-top-size*.84,row)
        covered.append((c.getPageNumber(),z,top,width(row),size,row))
    return y+lead*len(lines)
def one(x,y,t,font='B',size=12,col=ink,w=540,align='left'):
    return block(x,y,t,font,size,col,w,limit=1,align=align)
def left(x,y,t,w=250):
    return one(x,y,t,'B',11,muted,w)
@lru_cache(maxsize=64)
def drawing(key,tint):
    raw=data['art'][key]
    d=64 if '64 64' in raw else 24
    src=raw.replace('<svg ',f'<svg xmlns="http://www.w3.org/2000/svg" width="{d}" height="{d}" ').replace('currentColor',tint)
    return svg2rlg(BytesIO(src.encode('utf-8')))
def icon(key,x,y,s,tint=ink):
    g=drawing(key,tint)
    c.saveState()
    c.translate(x,H-y-s);c.scale(s/g.width,s/g.height)
    renderPDF.draw(g,c,0,0)
    c.restoreState()
def branding(n,tag):
    icon('mark',36,26,31)
    one(76,31,'Paper Bearings','F',19,ink,234)
    one(288,35,tag,'B',11.25,sea,251,'right')
    circle(562,41,14,navy)
    one(549,35,str(n),'B',12,white,26,'center')
    rule(36,65,576,65,ink,1.2)
def foot(n,t):
    rule(36,737,576,737,line,.8)
    one(36,749,t,'H',10,muted,497)
    one(535,749,f'{n} / 5','B',10,sea,41,'right')
def board(key,seat,x,y,s,active=(),reply=False):
    names=data['charts'][key][seat]
    gap=s/3
    rect(x,y,s,s,white,5,navy,1.3)
    for i,k in enumerate(names):
        a=x+i%3*gap;b=y+i//3*gap
        r=gap*(.54 if k=='water' else .69)
        rect(a+1.7,b+1.7,gap-3.4,gap-3.4,(cream if k!='water' else white if reply else pale),3)
        if k=='water' and reply:
            circle(a+gap/2,b+gap/2,gap*.31,white,sea,1)
        else:icon(k,a+(gap-r)/2,b+(gap-r)/2,r)
        if i in active:
            assert k=='water'
            circle(a+gap/2,b+gap/2,gap*.345,red)
            icon('boat',a+.226*gap,b+.237*gap,gap*.55)
            circle(a+gap/2,b+gap/2,gap*.345,'',ink,1)
    for i in (1,2):
        rule(x+i*gap,y,x+i*gap,y+s,sea,.7)
        rule(x,y+i*gap,x+s,y+i*gap,sea,.7)

def cover():
    branding(1,T('Facilitator guide','Guía docente'))
    one(36,82,T('Whose left?','¿La izquierda de quién?'),'F',33,ink,540)
    block(37,128,T('Ages 11 to 15   /   20 minutes   /   One writer and three new readers, one per phase.',
        'De 11 a 15 años   /   20 minutos   /   Un autor y tres lectores nuevos, uno por fase.'),'B',12,sea,535,limit=1)
    rect(36,166,540,194,aqua,10)
    left(52,180,T('Writer','Autor'),116)
    left(205,180,T('Reader','Lector'),116)
    board('example','writer',52,204,127,[3])
    board('example','reader',205,204,127,[3])
    icon('turn',181.5,254,21,navy)
    block(351,184,T('“Just left of the lighthouse.”','«Justo a la izquierda del faro».'),
          'I',18,navy,207,22.3,2)
    block(352,239,T('Two readers can follow the same words and choose different spots. Imagine turning one map halfway. The two boats now occupy opposite ends of a row.',
       'La misma frase lleva a dos lugares. Imagina que giras un plano media vuelta. Los barcos quedan en extremos opuestos de la misma fila.'),'H',12,ink,205,15.4,7)
    one(36,383,T('Start with their own words','Primero, sus propias palabras'),'F',21,navy)
    steps=[
      ('0 - 3',T('Set up','Preparación'),T('Print one set per writer, single-sided to fit A4 or Letter. Keep pages 1 and 5. Cut dashed lines on pages 2 to 4. Readers wait out of sight and earshot until their turn.',
       'Imprime un juego por autor a una cara en A4 o carta. Reserva 1 y 5. Recorta de 2 a 4 por las líneas discontinuas. Cada lector espera sin ver ni oír la actividad hasta su turno.')),
      ('3 - 7',T('Write A1','Escribe A1'),T('Give out the A maps and boat. No pointing or talking. The writer chooses a secret + and passes only the A1 note. The reader marks the A1 reply and returns both slips.',
       'Reparte los planos A y el barco. Sin hablar ni señalar, el autor elige un + secreto y pasa solo la nota A1. El lector marca la respuesta A1 y devuelve ambos papeles.')),
      ('7 - 13',T('Revise A2','Revisa A2'),T('Compare the first and possible second choices. Show the lighthouse example to the writer only. The writer keeps the same target but revises the note. Invite a fresh reader to try A2.',
       'Comparen la primera opción y la alternativa. Muestra el ejemplo del faro solo al autor. El autor mantiene el destino y revisa la nota. Pide a otra persona que pruebe A2.')),
      ('13 - 20',T('Transfer B','Prueba B'),T('Put away A. Give out B and the buoy. Without a sentence frame or model, try a new target with a new reader. Ask what survived the change of seat.',
       'Guarda A. Reparte B y la boya. Sin modelo ni plantilla, prueba otro destino con un nuevo lector. Pregunta qué se mantuvo al cambiar de asiento.'))]
    for i,(minutes,action,txt) in enumerate(steps):
        y=428+72*i
        rule(36,y-10,576,y-10,line,.65)
        one(37,y,minutes+' min','B',12,red,105)
        one(37,y+17,action,'B',12.5,ink,105)
        block(155,y,txt,'H',12,ink,417,15.25,4)
    foot(1,T('Materials   /   Pencils, scissors and an upright folder to hide the two maps.',
        'Materiales   /   Lápices, tijeras y una carpeta vertical para separar los planos.'))
    c.showPage()
def cards(k,n,piece):
    boat=piece=='boat'
    obj=T('the boat','el barco') if boat else T('the buoy','la boya')
    for j,seat in enumerate(['writer','reader']):
        a=j*396
        col=red if not j else sea
        icon('mark',35,a+26,25)
        one(67,a+30,'Paper Bearings','F',15,ink,163)
        one(282,a+32,T('Keep this edge at the top','Mantén este borde arriba'),'B',10.8,muted,245,'right')
        circle(559,a+39,16,col)
        one(547,a+32,k,'B',14,white,24,'center')
        rule(36,a+61,576,a+61,col,1.1)
        board(k,seat,36,a+86,241)
        one(302,a+85,T('Reader','Lector') if j else T('Writer','Autor'),'F',25,ink,274)
        label=T('Chart ','Plano ')+k+'   /   '+T('Boat' if boat else 'Buoy','Barco' if boat else 'Boya')
        one(303,a+120,label,'B',13,col,174)
        icon(piece,515,a+77,53)
        if not j:
            first=T('Choose one +. Mark it lightly in pencil and keep your map hidden.',
                    'Elige un amarre con +. Márcalo con lápiz y oculta tu plano.')
            second=T('Pass only note A1. Set the reply beside your map. Turn it until all three pictures are in the same squares as yours.',
                     'Pasa solo A1. Pon la respuesta junto a tu plano y gírala hasta que los tres dibujos ocupen las mismas casillas.') if boat else T(
                    'Put away the earlier notes. Write a new direction on slip B without help. Pass only your note.',
                    'Guarda las notas anteriores. Escribe una nueva instrucción en B sin ayuda. Pasa solo la nota.')
            last=T('Use A2 to rewrite for the same +. Find another reader if you can.',
                   'Usa A2 para indicar el mismo +. Si puedes, cambia de lector.') if boat else T(
                    'Beside your map, turn the reply to match all three pictures. Which words helped?',
                    'Junto a tu plano, gira la respuesta hasta alinear los tres dibujos. ¿Qué palabras ayudaron?')
        else:
            first=T('Keep your map upright. Read without hints. Place '+obj+' on one +. Leave the other spots open.',
                    'Lee sin pedir pistas. Mantén el plano derecho. Coloca '+obj+' en un +.')
            second=T('On your reply slip, mark that spot 1. If another spot also fits the words, mark it 2. Underline what led you there on the note.',
                    'Marca ese amarre con un 1 en tu respuesta. Si ves otro posible, ponle un 2. Subraya en la nota las palabras que te guiaron.')
            last=T('Return both slips, even if you leave the reply blank. Remove your piece.',
                   'Devuelve ambos papeles, aunque dejes la respuesta en blanco. Retira la pieza.')
        y=a+150
        for i,txt in enumerate((first,second,last)):
            circle(311,y+7.6,8.4,col)
            one(304,y+2,str(i+1),'B',10.8,white,14,'center')
            y=block(329,y,txt,'H',12,ink,246,15.3,5)+9.3
        assert y<a+344,(k,seat,language,y)
        for i,key in enumerate(['house','light','pines']):
            x=36+[0,111,192][i]
            icon(key,x,a+343,20)
            one(x+24,a+347,T(['Boathouse','Lighthouse','Pines'][i],['Cobertizo','Faro','Pinos'][i]),'B',10,ink,78)
        if not j:
            one(302,a+347,T('Private map. Pass only your note.','Plano privado. Pasa solo tu nota.'),'B',11.6,col,262)
        else:
            block(302,a+340,T('Cut out the piece or use a coin.','Recorta la pieza o usa una moneda.'),'B',11.5,col,196,14,2)
            c.setDash([3,2])
            rect(519,a+315,52,51,'',2,ink,.8)
            c.setDash()
            icon(piece,526,a+321,38)
        one(203,a+34,f'{n} / 5','H',9.2,muted,40)
    sep(396)
    c.showPage()

def slips():
    branding(4,T('Cut along the dashed lines','Recorta por las líneas discontinuas'))
    for i,k in enumerate(['A1','A2','B']):
        y=88+218*i
        for col,x in enumerate([36,322]):
            shade=sea if col else red
            rect(x,y,36,26,shade,6)
            one(x,y+6,k,'B',13.5,white,36,'center')
            one(x+47,y+4,T('Reader’s reply','Respuesta') if col else T('Writer’s note','Nota del autor'),'F',16.3,ink,194)
            if not col:
                text=T(['Give one direction for the boat.','Try new words for the same spot.','Give a fresh direction for the buoy.'][i],
                       ['Indica dónde colocar el barco.','Explica el mismo sitio de otra forma.','Indica dónde colocar la boya.'][i])
                block(x,y+39,text,'B',11.75,ink,249,15.8,2)
                writing(x,y+83,246,4,23)
                block(x,y+162,T('Reader, underline the words you used.','Lector, subraya las palabras que usaste.'),'H',11.3,muted,250,14,2)
            else:
                board(k[0],'reader',x,y+37,105,reply=True)
                block(x+116,y+38,T('Write 1 for your choice. Add 2 only if another spot fits.','Pon 1 en tu elección y 2 en otra solo si también encaja.'),'H',11.6,ink,134,13.7,4)
                block(x+116,y+99,T('Did you know the task or spot already?','¿Ya conocías la tarea o el destino?'),'B',11.25,ink,135,13,2)
                one(x+116,y+128,T('Yes   /   No   /   Unsure','Sí   /   No   /   No sé'),'B',11.3,sea,138)
                one(x,y+151,T('What decided it for you?','¿Qué te hizo decidir?'),'H',11.4,ink,250)
                rule(x,y+187,x+252,y+187,muted,.65)
        if i<2:sep(y+203)
    sep(75);sep(726)
    rule(304,75,304,726,muted,.85,[4,3])
    foot(4,T('Use a separate reply slip for each reading. Keep all six pieces free of names.',
       'Usa una respuesta distinta para cada lectura. Omite los nombres en los seis recortes.'))
    c.showPage()

def observe():
    branding(5,T('Observe and discuss','Observa y comenta'))
    one(36,83,T('A match with a doubt','Un acierto con dudas'),'F',30,ink,540)
    block(36,127,T('Invented example for A. Keep it covered until everyone finishes B.','Ejemplo ficticio de A. Tápalo hasta que todos terminen B.'),'B',12,sea,537)
    # Secret = cell 3 as seen by the writer. It becomes cell 5 on the reply.
    rect(36,158,540,163,cream,9)
    board('A','reader',50,178,113,reply=True)
    for x,t in [(50+113/6,'2'),(50+113*5/6,'1')]:
        one(x-10,178+113/2-8,t,'B',16,red,20,'center')
    one(47,296,T('Reader’s reply','Respuesta'),'B',10,ink,118,'center')
    block(183,174,T('“Next to the pines.”','«Al lado de los pinos».'),
         'I',18,ink,378,23,1)
    block(184,207,T('The reader chose the mooring on their right. It matched, but the left one also seemed possible. Which words could rule it out?',
         'El lector acertó con el amarre derecho, pero también consideró el izquierdo. ¿Qué palabras descartarían esa otra opción?'),'H',12.1,ink,375,15.25,4)
    block(184,266,T('Try “Use the row of the pines and the column of the lighthouse.”',
           'Prueba con «Usa la fila de los pinos y la columna del faro».'),
           'B',12.4,sea,368,16.1,3)
    one(36,347,T('What does the reading tell you?','¿Qué revela cada lectura?'),'F',20,ink,539)
    block(36,380,T('Align the three pictures with the writer’s map. Circle one result per phase. Leave unstarted phases blank. Mark Yes if the task or target was familiar. Compare only replies marked No.',
          'Alinea los tres dibujos con el plano del autor. Rodea un resultado por fase. Sin empezar, deja en blanco. Marca Sí si ya conocía la tarea o el destino. Compara solo respuestas con No.'),'H',12.1,ink,529,15.3,3)
    for i,key in enumerate(['A1','A2','B']):
        x=36+184*i
        rect(x,438,171,143,pale if i!=1 else aqua,8)
        one(x+11,450,key,'B',15,sea,149)
        block(x+11,473,T('1 correct, no second spot\n1 correct, 2 also given\nOnly 2 correct\nNo match\nNo reply',
                'Acierto sin alternativa\nAcierto con alternativa\nSolo acertó la segunda\nNingún acierto\nSin respuesta'),'H',11.35,ink,150,14.2,5)
        rule(x+11,549,x+160,549,line)
        one(x+11,557,T('Familiar?   Yes / No / ?', '¿Ya conocía?   Sí / No / ?'),'B',11,ink,151)
    one(36,595,T('Which words did the writer change, and why?','¿Qué palabras cambió el autor y por qué?'),'B',13,ink,540)
    writing(36,626,539,2,21)
    block(36,663,T('Count repeat readings as practice. Check B separately, with the same writer, a new map and target and no help. One hit cannot show that the words were clear or the lesson worked.',
        'Una repetición es práctica. En B comprueba que el mismo autor usó otro plano y destino sin ayuda. Analiza B por separado. Un acierto no demuestra que la frase fuera clara ni que la clase funcionara.'),
        'H',11.55,muted,536,14.5,3)
    refs=[('Sato & Matsushima (2006), Exp. 3','https://pubmed.ncbi.nlm.nih.gov/17037450/',36),
          ('TERC (2023), Barrier Game','https://www.terc.edu/edge/wp-content/uploads/sites/30/2023/09/Barrier-Game_Educator-Guide.pdf',311)]
    for label,url,x in refs:
        one(x,713,label,'B',10.6,sea,260)
        w=pdfmetrics.stringWidth(label,'B',10.6)
        rule(x,725,x+w,725,sea,.57)
        c.linkURL(url,(x,H-728,x+w,H-709),relative=0)
    foot(5,T('Paper Bearings by EazyHood with Codex   /   Original classroom exercise   /   MIT',
           'Paper Bearings de EazyHood con Codex   /   Actividad de aula original   /   MIT'))
    c.showPage()

for language in ['en','es']:
    covered.clear()
    destination=root/'guide'/f'paper-kit-{language}.pdf'
    memory=BytesIO()
    c=canvas.Canvas(memory,pagesize=(W,H),pageCompression=1,invariant=1,lang=language)
    c.setCreator('Paper Bearings')
    c.setTitle(T('Paper Bearings | Two seats, one harbour','Paper Bearings | Dos asientos, un puerto'))
    c.setAuthor('EazyHood with Codex')
    c.setSubject(T('Writing with a reader in mind','Taller para escribir pensando en el lector'))
    cover()
    cards('A',2,'boat')
    cards('B',3,'buoy')
    slips()
    observe()
    c.save()
    raw=memory.getvalue()
    pdf=PdfReader(BytesIO(raw))
    assert len(pdf.pages)==5
    for ix,page in enumerate(pdf.pages):
        full=page.extract_text()
        assert 'Paper Bearings' in full and f'{ix+1} / 5' in full
    for ix,(pa,x,y,w,h,t) in enumerate(covered):
        for (pb,u,v,a,b,l) in covered[:ix]:
            if pa!=pb:continue
            dx=min(x+w,u+a)-max(x,u)
            dy=min(y+h,v+b)-max(y,v)
            assert dx<1 or dy<.8,(pa,t,l,dx,dy)
    destination.write_bytes(raw)
    print(language,len(raw),'bytes',len(covered),'lines of type')
