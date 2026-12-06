from pathlib import Path
from io import BytesIO
import re, base64, json
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor, Color, white
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.graphics.barcode import qr
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/'index.html').read_text()
logo_data=re.search(r'class="headerlogo" src="data:image/[^;]+;base64,([^\"]+)"',source)[1]
artwork=json.loads(re.search(r'const artwork=(\{.*?\});const store=',source)[1])
def jpeg_reader(image):
 stream=BytesIO()
 image.convert('RGB').save(stream,format='JPEG',quality=90,optimize=True)
 stream.seek(0)
 return ImageReader(stream)
pdfmetrics.registerFont(TTFont('SFRegular','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('SFBold','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
pdfmetrics.registerFontFamily('SFRegular',normal='SFRegular',bold='SFBold',italic='SFRegular',boldItalic='SFBold')
OUT=ROOT/'Stickyfrog-Press-Kit.pdf'
W,H=612,792
c=canvas.Canvas(str(OUT),pagesize=(W,H))
c.setTitle('Stickyfrog - Electronic Press Kit')
c.setAuthor('Stickyfrog')
c.setSubject('Band overview, performance formats, lineup and booking requests')
green=HexColor('#88e52d');ink=HexColor('#121912');muted=HexColor('#53604f')
c.setFillColor(HexColor('#0b100b'));c.rect(0,H-225,W,225,fill=1,stroke=0)
c.setFillColor(green);c.rect(0,H-230,W,5,fill=1,stroke=0)
logo=Image.open(BytesIO(base64.b64decode(logo_data)))
logo.thumbnail((800,800),Image.Resampling.LANCZOS)
c.drawImage(jpeg_reader(logo),36,H-185,width=210,height=150,mask='auto',preserveAspectRatio=True,anchor='c')
c.setFillColor(green);c.setFont('SFBold',11);c.drawString(282,H-63,'ELECTRONIC PRESS KIT')
c.setFillColor(white);c.setFont('SFBold',29);c.drawString(282,H-103,'STICKYFROG')
c.setFont('SFBold',12);c.drawString(282,H-130,"WE'LL GET YOU HOPPIN'!")
c.setFillColor(HexColor('#ccd7c7'));c.setFont('SFRegular',10);c.drawString(282,H-158,'Rock covers. Original music.')
c.drawString(282,H-176,'Founded in Tamaqua, Pennsylvania | 1992')

body=ParagraphStyle('body',fontName='SFRegular',fontSize=10.5,leading=15,textColor=ink)
small=ParagraphStyle('small',parent=body,fontSize=9,leading=12)
def paragraph(text,x,y,width,style=body):
 p=Paragraph(text,style);_,height=p.wrap(width,1000);p.drawOn(c,x,y-height);return y-height
def heading(text,x,y):
 c.setFont('SFBold',12);c.setFillColor(ink);c.drawString(x,y,text);return y-15

y=H-263
y=heading('THE BAND',36,y)
y=paragraph('Stickyfrog brings together rock covers and original music with vocals, guitar, bass, keyboards and drums. Formed in Tamaqua in 1992, the band continues its Pennsylvania roots with a lineup built around a shared love of live rock music.',36,y,540)-22
y=heading('TWO WAYS TO GET THE FROG',36,y)
left=y
paragraph('<b>STICKYFROG</b><br/>The full rock band: vocals, guitar, bass, keyboards and drums.',36,left,250)
paragraph('<b>BARE BONES</b><br/>Josh and B, the acoustic offshoot of Stickyfrog.',326,left,250)
y=left-70
y=heading('MEET THE LINEUP',36,y)
members=[('josh','JOSHUA','Vocals'),('scotty','SCOTTY V','Guitar'),('b','B.','Bass / founder'),('joe','JOE','Keyboards'),('tj','TJ','Drums / percussion')]
for i,(key,name,role) in enumerate(members):
 x=36+i*110
 image=Image.open(BytesIO(base64.b64decode(artwork[key].split(',',1)[1])))
 image.thumbnail((440,440),Image.Resampling.LANCZOS)
 c.drawImage(jpeg_reader(image),x,y-104,width=100,height=100,preserveAspectRatio=True,anchor='c',mask='auto')
 c.setFillColor(ink);c.setFont('SFBold',9);c.drawString(x,y-119,name)
 c.setFillColor(muted);c.setFont('SFRegular',8);c.drawString(x,y-133,role)
y=y-167
c.setFillColor(HexColor('#f0f5eb'));c.roundRect(28,63,556,114,12,fill=1,stroke=0)
heading('BOOK STICKYFROG OR BARE BONES',42,155)
paragraph('Send your preferred date, venue, event location and performance format through the official app. Stickyfrog will follow up about availability and event details.',42,136,414,small)
url='https://bdougherty0269.github.io/Stickyfrog-/#booking'
c.setFillColor(HexColor('#287209'));c.setFont('SFBold',9);c.drawString(42,87,'OPEN THE BOOKING FORM')
c.linkURL(url,(42,83,260,100),relative=0)
code=qr.QrCodeWidget(url);bounds=code.getBounds();size=82
d=Drawing(size,size,transform=[size/(bounds[2]-bounds[0]),0,0,size/(bounds[3]-bounds[1]),0,0]);d.add(code);renderPDF.draw(d,c,482,79)
c.setFillColor(muted);c.setFont('SFRegular',8);c.drawString(36,43,'Official app: bdougherty0269.github.io/Stickyfrog-/')
c.linkURL('https://bdougherty0269.github.io/Stickyfrog-/',(36,40,330,53),relative=0)
c.drawRightString(576,43,'December 2026')
c.save()
print(OUT)
