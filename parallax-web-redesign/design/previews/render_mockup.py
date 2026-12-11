from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

W,H,S=1600,1000,2
im=Image.new('RGB',(W*S,H*S),(23,25,28)); d=ImageDraw.Draw(im)

def c(h):
    h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def rect(box, fill, outline=None, radius=0, width=1):
    box=tuple(int(v*S) for v in box)
    if radius: d.rounded_rectangle(box, radius=int(radius*S), fill=c(fill) if isinstance(fill,str) else fill, outline=c(outline) if isinstance(outline,str) else outline, width=width*S)
    else: d.rectangle(box, fill=c(fill) if isinstance(fill,str) else fill, outline=c(outline) if isinstance(outline,str) else outline, width=width*S)
def line(points, fill, width=1): d.line([(int(x*S),int(y*S)) for x,y in points], fill=c(fill), width=width*S, joint='curve')
def ellipse(box, fill=None, outline=None, width=1): d.ellipse(tuple(int(v*S) for v in box), fill=c(fill) if isinstance(fill,str) else fill, outline=c(outline) if isinstance(outline,str) else outline, width=width*S)
FONT='/usr/share/fonts/opentype/inter/Inter-Regular.otf'
MED='/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf'
BOLD='/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'
MONO='/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
def f(sz, weight='regular'):
    path= BOLD if weight=='bold' else MED if weight=='medium' else FONT
    return ImageFont.truetype(path, int(sz*S))
def t(x,y,text,sz=12,color='#f1f3f6',weight='regular',anchor=None):
    d.text((int(x*S),int(y*S)), text, font=f(sz,weight), fill=c(color), anchor=anchor)
def mono(x,y,text,sz=9,color='#c5cad3'):
    d.text((int(x*S),int(y*S)), text, font=ImageFont.truetype(MONO,int(sz*S)), fill=c(color))
def roundtext(x,y,w,h,text,fg,bg,sz=8):
    rect((x,y,x+w,y+h),bg,radius=5)
    t(x+8,y+4,text,sz,fg,'medium')

def thumb(x,y,kind):
    colors={'overview':('#25253b','#b6b2ff'),'changes':('#332a22','#e6b67b'),'graph':('#20332e','#89c9b1'),'integrations':('#222d3e','#9bb8ee'),'migrations':('#30283c','#c0a6e8'),'verification':('#21352d','#85c9a4'),'terminal':('#25292f','#c2c8d4'),'runs':('#342d22','#e4bd83'),'policies':('#27283d','#b1b4ff'),'settings':('#252a30','#aeb7c2')}
    bg,fg=colors[kind]; rect((x,y,x+36,y+34),bg,outline='#3a414b',radius=7)
    if kind=='overview':
        line([(x+7,y+12),(x+17,y+7),(x+25,y+17),(x+31,y+10)],fg,1); [ellipse((xx-2,yy-2,xx+2,yy+2),fg) for xx,yy in [(x+7,y+12),(x+17,y+7),(x+25,y+17),(x+31,y+10)]]
    elif kind=='changes':
        [line([(x+7,y+9+i*7),(x+27-i*3,y+9+i*7)],fg,2) for i in range(3)]
        line([(x+27,y+8),(x+30,y+11),(x+27,y+14)],fg,1)
    elif kind=='graph':
        pts=[(x+8,y+25),(x+16,y+9),(x+29,y+8),(x+29,y+25)]
        line([pts[0],pts[1],pts[2]],fg,1); line([pts[1],pts[3]],fg,1)
        for xx,yy in pts: ellipse((xx-3,yy-3,xx+3,yy+3),bg,fg,1)
    elif kind=='integrations':
        rect((x+5,y+9,x+14,y+22),None,fg,4,1); rect((x+23,y+9,x+32,y+22),None,fg,4,1); line([(x+14,y+15),(x+23,y+15)],fg,1)
    elif kind=='migrations':
        rect((x+7,y+6,x+22,y+27),None,fg,3,1); line([(x+10,y+13),(x+19,y+13)],fg,1); line([(x+10,y+18),(x+18,y+18)],fg,1); line([(x+24,y+15),(x+31,y+15)],fg,1); line([(x+28,y+12),(x+31,y+15),(x+28,y+18)],fg,1)
    elif kind=='verification':
        line([(x+18,y+6),(x+29,y+10),(x+28,y+21),(x+18,y+28),(x+8,y+21),(x+7,y+10),(x+18,y+6)],fg,1); line([(x+12,y+17),(x+17,y+21),(x+24,y+13)],fg,1)
    elif kind=='terminal':
        rect((x+5,y+7,x+31,y+27),None,fg,4,1); line([(x+10,y+13),(x+15,y+17),(x+10,y+21)],fg,1); line([(x+18,y+21),(x+26,y+21)],fg,1)
    elif kind=='runs':
        ellipse((x+6,y+8,x+25,y+27),None,fg,1); line([(x+16,y+12),(x+16,y+18),(x+21,y+21)],fg,1); line([(x+26,y+12),(x+31,y+12)],fg,1)
    elif kind=='policies':
        for yy,xx in [(10,15),(17,25),(24,11)]:
            line([(x+6,y+yy),(x+30,y+yy)],fg,1); ellipse((x+xx-2,y+yy-2,x+xx+2,y+yy+2),bg,fg,1)
    else:
        ellipse((x+10,y+7,x+27,y+24),None,fg,1); line([(x+18,y+4),(x+18,y+9)],fg,1); line([(x+18,y+22),(x+18,y+28)],fg,1)

# Base and sidebar
rect((0,0,258,H),'#121417'); rect((257,0,258,H),'#30353c')
# Brand mark hex
line([(37,24),(49,31),(49,45),(37,52),(25,45),(25,31),(37,24)],'#d5d8ff',1)
line([(25,31),(37,38),(49,31)],'#d5d8ff',1); line([(37,38),(37,52)],'#d5d8ff',1); ellipse((33,34,41,42),'#d5d8ff')
t(61,25,'parallax',22,'#f2f3f7','bold'); t(62,51,'DEPENDENCY INTELLIGENCE',8,'#89919d','bold')
line([(0,82),(258,82)],'#292e34',1)
# workspace
rect((13,98,245,156),'#191c20','#30353c',8)
rect((23,112,52,141),'#343750','#4b4d70',8); t(38,118,'N',12,'#dedfff','bold',anchor='mm')
t(62,109,'Northstar',11,'#e2e5eb','medium'); t(62,128,'Production workspace',9,'#89919d'); t(218,116,'⌄',15,'#87919d')

def navgroup(label,count,y):
    t(20,y,label,8,'#707985','bold'); t(226,y,str(count).zfill(2),8,'#59626d','medium',anchor='ra')
navgroup('WORKSPACE',5,174)
items=[('Overview','Workspace health','overview'),('Changes','Upstream change feed','changes'),('Integrations','Providers & contracts','integrations'),('Migrations','Proposals & pull requests','migrations'),('Verification','CI results & evidence','verification')]
y=190
for idx,(name,desc,kind) in enumerate(items):
    if idx==0:
        rect((11,y,247,y+45),'#242638','#353650',8)
        rect((244,y+9,247,y+36),'#9994ff',radius=1)
    thumb(19,y+5,kind)
    t(64,y+10,name,10,'#f1efff' if idx==0 else '#d8dce3','medium')
    t(64,y+26,desc,8,'#a5a5c1' if idx==0 else '#78818d')
    y+=52
line([(13,456),(245,456)],'#292e34',1)
navgroup('DEVELOPER TOOLS',3,470)
y=492
for name,desc,kind in [('CLI','Local developer workflow','terminal'),('Analysis runs','Scan and report history','runs'),('Policies','Guardrails & approvals','policies')]:
    thumb(19,y+4,kind); t(64,y+9,name,10,'#d8dce3','medium'); t(64,y+25,desc,8,'#78818d'); y+=46
line([(13,648),(245,648)],'#292e34',1); thumb(19,662,'settings'); t(64,668,'Settings',10,'#d8dce3','medium'); t(64,684,'Workspace configuration',8,'#78818d')
# sidebar bottom
rect((13,821,245,868),'#1a2822','#2d4037',8); ellipse((23,838,30,845),'#72c6a1'); t(39,831,'Systems operational',9,'#d8e8df','medium'); t(39,846,'All Parallax services',8,'#87a596')
ellipse((18,887,48,917),'#34384b','#4b4e68',1); t(33,893,'AM',8,'#e1e2ff','bold',anchor='mm'); t(57,888,'Alex Morgan',9,'#d9dde3','medium'); t(57,904,'Workspace admin',8,'#78818c')

# Main topbar
rect((258,0,W,62),'#191b1e'); line([(258,61),(W,61)],'#292e34',1)
t(290,24,'Northstar',10,'#818995'); t(347,23,'›',12,'#59616c'); t(363,24,'Overview',10,'#d9dde4','medium')
rect((1118,14,1370,47),'#202328','#333941',7); t(1131,23,'⌕',15,'#89939f'); t(1151,25,'Search anything...',9,'#89939f'); rect((1321,21,1359,40),'#292e34','#414751',4); t(1340,25,'⌘ K',8,'#a4abb5','medium',anchor='mm')
# bell outline and user
ellipse((1390,23,1404,37),None,'#8f99a5',1); line([(1390,34),(1388,38),(1406,38),(1404,34)],'#8f99a5',1); ellipse((1401,21,1405,25),'#a39cff')
t(1435,25,'Help & support',9,'#aab1ba'); line([(1521,18),(1521,44)],'#30353c',1)
ellipse((1540,17,1572,49),'#34384b','#4b4e68',1); t(1556,33,'AM',8,'#e1e2ff','bold',anchor='mm')

# Main content coords
x0=290; right=1566
# Page heading
t(x0,91,'WORKSPACE / PRODUCTION API',8,'#858e9a','bold'); t(x0,113,'Overview',27,'#f1f3f6','bold'); t(x0,151,'A clear view of what is changing across your software dependencies.',11,'#929aa5')
rect((1320,113,1440,148),'#24282d','#3a4048',7); t(1380,131,'Documentation',9,'#d2d7df','medium',anchor='mm')
rect((1448,113,1566,148),'#655fd0','#7771e2',7); t(1507,131,'▶  Run analysis',9,'#f7f6ff','medium',anchor='mm')

# Hero
rect((290,180,1566,427),'#1e2126','#373b44',13)
# left text
roundtext(316,201,118,22,'MONITORING ACTIVE','#8bd6b5','#20352e',8)
t(316,243,'Know what changed.',25,'#f1f3f6','bold'); t(316,274,'Prove what still works.',25,'#aaa6ff','bold')
t(316,313,'Parallax connects upstream API contracts to the code that depends on them,',10,'#939ca8'); t(316,330,'so your team can understand risk before it becomes a release problem.',10,'#939ca8')
rect((316,363,456,397),'#655fd0','#7771e2',7); t(386,376,'Review 4 changes  →',9,'#f7f6ff','medium',anchor='mm')
t(472,376,'Explore impact evidence',9,'#a6aeba','medium')
line([(902,180),(902,427)],'#30353c',1)
t(929,199,'CONTRACT-TO-CODE GRAPH',8,'#77818d','bold'); t(1517,199,'LIVE MODEL · DEMO DATA',7,'#626b75','medium',anchor='ra')
# hero graph
# connector curves
line([(1035,291),(1082,291),(1110,330),(1163,330),(1198,289),(1268,289)],'#a19cff',2)
line([(1035,291),(1081,291),(1111,374),(1164,374),(1200,337),(1268,337)],'#526174',1)
line([(1035,291),(1080,291),(1110,242),(1163,242),(1198,384),(1268,384)],'#3b444e',1)
# node card drawing
for bx,by,bw,bh,title,sub,accent in [(943,268,98,46,'API contract','v1.8 → v1.9','#84a9d1'),(1110,308,112,46,'SDK method','retrieve()','#d5a36a'),(1283,267,116,46,'App code','3 references','#79b499'),(1283,362,116,46,'Test suite','2 linked tests','#8a9fc8'),(1110,218,112,46,'Change event','CHG-1042','#9e98e8')]:
    rect((bx,by,bx+bw,by+bh),'#242a31',accent,8)
    ellipse((bx+10,by+18,bx+18,by+26),accent)
    t(bx+24,by+11,title,8,'#dce1e8','medium'); t(bx+24,by+27,sub,7,'#8793a1')
# hero legend
for xx,col,lab in [(943,'#84a9d1','Contract'),(1010,'#d5a36a','SDK'),(1062,'#79b499','Application'),(1152,'#8a9fc8','Evidence')]:
    ellipse((xx,405,xx+6,411),col); t(xx+10,402,lab,7,'#7f8995')

# stats
stats=[('Connected repositories','04','+1 this month','Across 3 workspaces','overview','#b1b6c1'),('Tracked contracts','18','12 fresh','6 sources need attention','file','#72c6a1'),('Open impacts','04','2 high risk','1 confirmed · 2 probable · 1 unresolved','activity','#e1b56f'),('Verified migrations','12','+3 this week','Across 9 pull requests','check','#72c6a1')]
card_w=(1276-3*12)/4
for i,(lab,val,delta,note,ico,col) in enumerate(stats):
    xx=290+i*(card_w+12); rect((xx,442,xx+card_w,548),'#1d2024','#30353c',10)
    t(xx+16,457,lab,9,'#9099a5'); rect((xx+card_w-41,452,xx+card_w-15,478),'#2b3037',radius=7); t(xx+card_w-28,465,ico[0].upper(),11,col,'bold',anchor='mm')
    t(xx+16,483,val,25,'#f1f3f6','bold'); t(xx+64,493,delta,8,'#72c6a1' if 'fresh' in delta or '+' in delta else '#e1b56f','medium'); t(xx+16,522,note,8,'#77818d')

# lower left large table / right verification
leftx,leftw=290,800; rightx,rightw=1104,462
rect((leftx,565,leftx+leftw,930),'#1d2024','#30353c',10); t(leftx+16,583,'Change attention',12,'#f0f2f6','medium'); t(leftx+leftw-120,585,'View all changes  →',8,'#aaa5ff','medium')
t(leftx+18,617,'CHANGE',7,'#79838f','bold'); t(leftx+365,617,'PROVIDER / OPERATION',7,'#79838f','bold'); t(leftx+580,617,'RISK',7,'#79838f','bold'); t(leftx+665,617,'IMPACT',7,'#79838f','bold'); t(leftx+744,617,'DETECTED',7,'#79838f','bold')
line([(leftx+14,634),(leftx+leftw-14,634)],'#30353c',1)
rows=[('Response property removed','CHG-1042 · Customer.properties.email','Stripe','GET /v1/customers/{id}','High','Confirmed','12m ago'),('Enum value added','CHG-1041 · Contact.lifecycleStage','HubSpot','GET /crm/v3/objects/contacts','Low','Probable','48m ago'),('Endpoint deprecated','CHG-1038 · paths./v1/invoices.post','Billing API','POST /v1/invoices','Medium','Uncertain','Yesterday')]
for i,row in enumerate(rows):
    yy=651+i*81
    t(leftx+18,yy,row[0],9,'#dfe3e9','medium'); t(leftx+18,yy+19,row[1],7,'#7e8894')
    t(leftx+365,yy,row[2],8,'#d4dae2','medium'); t(leftx+365,yy+17,row[3],7,'#7e8894')
    col={'High':'#f09a9a','Medium':'#ecc27e','Low':'#bcc3cc'}[row[4]]; bg={'High':'#3d2729','Medium':'#3a3021','Low':'#2b3036'}[row[4]]
    roundtext(leftx+580,yy-2,58,19,row[4].upper(),col,bg,7)
    impactcol={'Confirmed':'#8bd6b5','Probable':'#ecc27e','Uncertain':'#a1c6f1'}[row[5]]; impactbg={'Confirmed':'#20352e','Probable':'#3a3021','Uncertain':'#243343'}[row[5]]
    roundtext(leftx+665,yy-2,78,19,row[5].upper(),impactcol,impactbg,7); t(leftx+744,yy+2,row[6],7,'#89929e')
    line([(leftx+14,yy+55),(leftx+leftw-14,yy+55)],'#292e34',1)
t(leftx+17,911,'Illustrative workspace data. Findings require source and impact evidence.',7,'#737d88')

rect((rightx,565,rightx+rightw,789),'#1d2024','#30353c',10); t(rightx+16,583,'Verification activity',12,'#f0f2f6','medium'); t(rightx+rightw-30,584,'•••',11,'#78818d',anchor='mm')
t(rightx+17,612,'92%',24,'#f1f3f6','bold'); t(rightx+86,625,'configured checks passed',8,'#8b95a0')
rect((rightx+17,650,rightx+rightw-17,656),'#343a40',radius=3); rect((rightx+17,650,rightx+17+(rightw-34)*.92,656),'#70bd99',radius=3)
ellipse((rightx+17,667,rightx+23,673),'#72c6a1'); t(rightx+28,665,'Passed 23',7,'#89929d'); ellipse((rightx+98,667,rightx+104,673),'#e1b56f'); t(rightx+109,665,'Incomplete 2',7,'#89929d')
line([(rightx+15,687),(rightx+rightw-15,687)],'#292e34',1)
ellipse((rightx+17,703,rightx+38,724),'#20352e'); t(rightx+27,713,'✓',10,'#72c6a1','bold',anchor='mm'); t(rightx+47,702,'HubSpot migration verified',8,'#d4d9e0','medium'); t(rightx+47,717,'PR #126 · 4 checks passed',7,'#828c98'); t(rightx+rightw-18,707,'Yesterday',7,'#75808c',anchor='ra')
ellipse((rightx+17,741,rightx+38,762),'#3a3021'); t(rightx+27,751,'◷',10,'#e1b56f','bold',anchor='mm'); t(rightx+47,740,'Stripe migration incomplete',8,'#d4d9e0','medium'); t(rightx+47,755,'PR #128 · integration tests not run',7,'#828c98'); t(rightx+rightw-18,745,'8 min',7,'#75808c',anchor='ra')
rect((rightx,803,rightx+rightw,930),'#1d2024','#30353c',10); t(rightx+16,821,'Start from your terminal',11,'#f0f2f6','medium'); roundtext(rightx+rightw-53,815,36,19,'CLI','#c1bdff','#302e49',7); t(rightx+16,844,'Run a local scan before connecting a repository.',8,'#89939f')
rect((rightx+16,865,rightx+rightw-16,895),'#141619','#30353c',6); t(rightx+27,875,'$',10,'#72c6a1','medium'); mono(rightx+42,876,'npx @parallax/cli scan .',8,'#d8dce3'); t(rightx+rightw-31,875,'▢',10,'#7e8995')
t(rightx+16,907,'Explore the CLI  →',8,'#aaa5ff','medium')
# footer
# final image scale down
im=im.resize((W,H),Image.Resampling.LANCZOS)
out=Path('/mnt/data/parallax-web-redesign/design/previews/parallax-overview-dark.png'); im.save(out,quality=95)
print(out, out.stat().st_size)
