from pathlib import Path
import html
out=Path('/tmp/pto-cad-preview');out.mkdir(exist_ok=True)
types=[('p1','Учебный корпус. Школа','«Пример 1» (школа)',1,['Учебный класс 101','Учебный класс 102','Кабинет 103','Учебный класс 104'],['Вестибюль','Гардероб','Санузел','Электрощитовая']),('p2','Дошкольное учреждение','«Пример 2» (детский сад)',2,['Игровая 101','Спальня 102','Групповая 103','Игровая 104'],['Приёмная','Раздевальная','Санузел','Электрощитовая']),('p8','Административное здание','«Пример 8» (бизнес-центр)',8,['Офис 101','Переговорная 102','Офис 103','Офис 104'],['Ресепшен','Архив','Санузел','Электрощитовая']),('primer','Общественное здание','«Пример» (общественное здание)',9,['Помещение 101','Кабинет 102','Кабинет 103','Помещение 104'],['Холл','Подсобная','Санузел','Электрощитовая'])]
for key,title,obj,num,top,bot in types:
    a=[]
    def line(x1,y1,x2,y2,cls='fine'):a.append(f'<line class="{cls}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}"/>')
    def rect(x,y,w,h,cls='fine'):a.append(f'<rect class="{cls}" x="{x}" y="{y}" width="{w}" height="{h}"/>')
    def path(d,cls='fine'):a.append(f'<path class="{cls}" d="{d}"/>')
    def text(x,y,s,cls='txt',anc='start'):a.append(f'<text class="{cls}" x="{x}" y="{y}" text-anchor="{anc}">{html.escape(str(s))}</text>')
    def circ(x,y,r,cls='fine'):a.append(f'<circle class="{cls}" cx="{x}" cy="{y}" r="{r}"/>')
    def dim(x1,y1,x2,y2,word,vert=False):
        line(x1,y1,x2,y2,'dimension')
        for x,y in [(x1,y1),(x2,y2)]:line(x-4,y+4,x+4,y-4,'dimension')
        if vert:a.append(f'<text class="dtext" transform="translate({x1-5} {(y1+y2)/2}) rotate(-90)" text-anchor="middle">{word}</text>')
        else:text((x1+x2)/2,y1-5,word,'dtext','middle')
    def door(x,y,down):
        # Opening and hinged swing, not decoration.
        s=1 if down else -1
        line(x,y,x+26,y,'opening');line(x,y,x,y+s*26,'partition')
        path(f'M{x+26} {y} A26 26 0 0 {1 if down else 0} {x} {y+s*26}','fine')
    def outlet(x,y):
        circ(x,y,3,'electric');line(x-5,y,x+5,y,'electric');line(x,y-3,x,y-7,'electric')
    def lum(x,y):
        circ(x,y,6,'electric');line(x-4,y-4,x+4,y+4,'electric');line(x+4,y-4,x-4,y+4,'electric')
    rect(8,8,984,664,'frame')
    text(34,34,'ИСПОЛНИТЕЛЬНАЯ СХЕМА  ИС-1','heading')
    text(34,48,'Система электроснабжения. Кабельные трассы 1-го этажа','subtitle')
    text(34,61,f'{title} · {obj}, г. Примерск, ул. Примерная, д. {num}','small')
    # Architectural grid and dimensional chains
    for i,x in enumerate(range(100,701,150),1):
        line(x,90,x,504,'axis');circ(x,83,9,'axisBubble');text(x,86,i,'small','middle')
        line(x,95,x,115,'dimension');line(x,475,x,521,'dimension')
    for label,y in [('А',115),('Б',295),('В',475)]:
        line(73,y,725,y,'axis');circ(62,y,9,'axisBubble');text(62,y+3,label,'small','middle')
    for x in range(100,700,150):dim(x,513,x+150,513,'6000')
    dim(100,530,700,530,'24000')
    dim(80,115,80,295,'7200',True);dim(80,295,80,475,'7200',True);dim(42,115,42,475,'14400',True)
    # double exterior wall + continuous structural columns
    rect(100,115,600,360,'wallFill');rect(106,121,588,348,'wallInner')
    for x in range(100,701,150):
        for y in (115,295,475):rect(x-5,y-5,10,10,'column')
    for x in range(250,700,150):
        line(x,122,x,250,'partition');line(x+4,122,x+4,250,'partition')
        line(x,340,x,469,'partition');line(x+4,340,x+4,469,'partition')
    for y in (250,340):
        line(106,y,694,y,'partition');line(106,y+4,694,y+4,'partition')
    # Doors, windows, room numbers and furnishings
    for i in range(4):
        x=100+i*150
        for pos in (x+30,x+85):
            line(pos,115,pos+42,115,'opening');line(pos,118,pos+42,118,'fine')
            line(pos,475,pos+42,475,'opening');line(pos,472,pos+42,472,'fine')
        door(x+96,252,False);door(x+20,342,True)
        text(x+75,149,top[i],'room','middle');text(x+75,452,bot[i],'room','middle')
        if i<3:
            for yy in (158,190,218):
                for dx in (28,66,104):rect(x+dx,yy,22,13,'furniture')
        for yy in (385,418):
            if i!=3:rect(x+50,yy,55,12,'furniture')
        for xx in (x+35,x+85):
            lum(xx,178);lum(xx,401)
        for xx in (x+24,x+50):outlet(xx,131)
        outlet(x+125,456)
    # Stair landing at entrance and sanitary partition.
    rect(110,352,38,82,'partition')
    for y in range(360,430,7):line(111,y,146,y,'fine')
    text(135,395,'↑','small','middle')
    rect(410,355,60,45,'partition');line(440,355,440,400,'partition');rect(412,360,10,14,'furniture');rect(445,360,10,14,'furniture')
    # Cable tray centreline, offset, junctions and routing dimension references.
    rect(100,284,600,10,'tray');line(100,289,700,289,'trayCenter')
    text(115,279,'ЛК-1 200×50 · отм. +3,200','note')
    rect(655,348,25,38,'panel');text(646,396,'ЩР-1','note');path('M667 348V289H100','routeMain')
    for i in range(4):
        x=100+i*150
        xx=x+85
        path(f'M{xx} 289V178H{x+35}','route')
        path(f'M{xx+10} 289V401H{x+35}','route')
        circ(xx,289,3,'junction');circ(xx+10,289,3,'junction')
        text(xx+8,228,f'Гр.{i+1}.1','label');text(xx+15,365,f'Гр.{i+1}.2','label')
        path(f'M{x+35} 178V131H{x+50}','routeThin')
        path(f'M{x+35} 401V456H{x+125}','routeThin')
    text(400,319,'Коридор. Прокладка по низу перекрытия','room','middle')
    # Detail box at right; separate technical legend and notes; drawing stamp.
    text(748,80,'УСЛОВНЫЕ ОБОЗНАЧЕНИЯ','subheading')
    for n,(label,cl) in enumerate([('Кабельный лоток 200×50','tray'),('Кабельные линии в лотке','routeMain'),('Кабель в гофротрубе Ø20','route'),('Скрытая спусковая линия','routeThin')]):
        y=99+n*19;line(750,y,786,y,cl);text(794,y+3,label,'small')
    lum(767,180);text(794,183,'Светильник, условно','small')
    outlet(767,199);text(794,202,'Розетка, условно','small')
    rect(759,213,16,16,'panel');text(794,225,'Распределительный щит','small')
    line(745,237,969,237,'fine')
    text(748,255,'УЗЕЛ 1. КРЕПЛЕНИЕ ЛОТКА','subheading')
    rect(762,270,175,13,'wallFill');line(762,278,937,278,'partition')
    for x in (799,902):
        line(x,284,x,327,'partition');rect(x-3,280,6,8,'column')
    rect(786,327,129,7,'wallFill');rect(803,313,94,14,'tray')
    for x in range(811,897,12):circ(x,319,3,'electric')
    text(748,351,'Анкер М8; шпилька М8; траверса','small')
    text(748,363,'Лоток перфорированный, h=50 мм','small')
    line(745,379,969,379,'fine')
    text(748,397,'ПРИМЕЧАНИЯ','subheading')
    for i,v in enumerate(['1. План демонстрационный, не обмерный.','2. Отметки условно от уровня чистого пола.','3. Кабель ВВГнг(А)-LS 3×2,5.','4. Схема иллюстрирует оформление ИД.','5. Размеры приведены в мм; М 1:100.']):text(748,413+i*14,v,'small')
    text(748,492,'ДЕМО-ВЕДОМОСТЬ','subheading')
    text(748,506,'Лоток 24 м; кабель 120 м (ок. 112 + 8 м запас)','small')
    text(748,518,'Подрозетники 12 шт. Объёмы условные.','small')
    text(34,552,'Приложение к АОСР № 1–3 · ПР-01-ЭОМ, листы 3–5','small')
    text(34,568,'ДЕМОНСТРАЦИОННЫЙ ОБРАЗЕЦ. Не является исполнительной документацией фактического объекта.','note')
    # conventional SPDS-style stamp, empty signature cells
    rect(553,576,419,80,'frame');line(553,596,972,596,'fine');line(553,624,972,624,'fine');line(553,640,972,640,'fine')
    for x in [608,666,714]:line(x,596,x,656,'fine')
    for x in [840,891,936]:line(x,624,x,656,'fine')
    text(762,589,'ПР-01-ЭОМ.ИД · ИС-1','subtitle','middle')
    text(558,608,'Разработал','tiny');text(613,608,'Петров П.П.','tiny');text(671,608,'Подпись','tiny');text(558,619,'Проверил','tiny');text(613,619,'Иванов И.И.','tiny')
    text(722,608,'Исполнительная схема кабельных трасс','small');text(722,620,'План 1 этажа','small')
    text(558,635,'Дата','tiny');text(613,635,'27.03.26','tiny');text(671,635,'Масштаб','tiny');text(671,650,'1:100','tiny')
    text(722,635,'ООО «Пример-Монтаж»','small');text(844,635,'Стадия','tiny');text(896,635,'Лист','tiny');text(940,635,'Листов','tiny')
    text(865,650,'И','small','middle');text(913,650,'1','small','middle');text(953,650,'1','small','middle')
    css='''@page{size:A3 landscape;margin:10mm}html,body{margin:0;padding:0;background:white}svg{width:400mm;height:272mm;display:block;font-family:Arial,sans-serif}.fine,.partition,.frame,.axis,.dimension,.wallFill,.wallInner,.opening,.column,.furniture,.axisBubble,.tray,.trayCenter,.route,.routeMain,.routeThin,.junction,.panel,.electric{fill:none;stroke:#161b22;stroke-width:.8}.frame{stroke-width:1.65}.partition{stroke-width:1.5}.wallFill{fill:#e8e9eb;stroke-width:1.8}.wallInner{fill:#fff;stroke-width:1}.opening{stroke:white;stroke-width:7}.column{fill:#363d42;stroke:none}.axis{stroke:#78818b;stroke-width:.5;stroke-dasharray:12 4 2 4}.dimension{stroke:#49505a;stroke-width:.6}.axisBubble{fill:white}.furniture{stroke:#a0a7ae;stroke-width:.65}.tray{stroke:#6b7078;fill:#e1e3e8;stroke-width:.7}.trayCenter{stroke:#333;stroke-dasharray:6 3;stroke-width:.7}.routeMain{stroke:#a3242e;stroke-width:2;fill:none}.route{stroke:#174d89;stroke-width:1.65;fill:none}.routeThin{stroke:#174d89;stroke-width:1;stroke-dasharray:5 3;fill:none}.junction{stroke:#174d89;fill:white;stroke-width:1.6}.panel{stroke:#a3242e;stroke-width:1.5;fill:#fff}.electric{stroke:#174d89;stroke-width:1.25;fill:none}.heading{font-size:15px;font-weight:bold}.subtitle{font-size:10px;font-weight:bold}.subheading{font-size:10px;font-weight:bold}.txt,.small,.label,.room,.note,.dtext,.tiny{font-size:8px;fill:#20262c}.room{font-size:9px}.note{font-weight:bold;font-size:9px}.label{fill:#174d89;paint-order:stroke;stroke:#fff;stroke-width:2px}.tiny{font-size:7px}.dtext{font-size:8px}.small{font-size:8px}'''
    svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 680" role="img" aria-label="Демонстрационная исполнительная схема в векторном формате">'+''.join(a)+'</svg>'
    (out/f'{key}.html').write_text('<!doctype html><html lang="ru"><meta charset="utf-8"><title>Исполнительная схема ИС-1 (демо)</title><style>'+css+'</style>'+svg+'</html>')
