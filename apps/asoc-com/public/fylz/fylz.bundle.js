(()=>{var d=(t,e=document)=>e.querySelector(t),X=(t,e=document)=>[...e.querySelectorAll(t)],h=(t,e=0,n=1)=>t<e?e:t>n?n:t,V=(t,e,n)=>t+(e-t)*n,ct=(t,e,n)=>(n=h((n-t)/(e-t)),n*n*(3-2*n)),at=matchMedia("(prefers-reduced-motion: reduce)"),xt=t=>{let e=t.getBoundingClientRect();return h(-e.top/Math.max(1,e.height-innerHeight))};function Me(t,e=2){let n=t.getContext("2d"),o=0,a=0,i=1,l=()=>{let c=t.getBoundingClientRect();o=c.width,a=c.height,i=Math.min(e,devicePixelRatio||1),t.width=Math.max(1,Math.round(o*i)),t.height=Math.max(1,Math.round(a*i)),t._new=!0};return new ResizeObserver(l).observe(t),l(),()=>(n.setTransform(i,0,0,i,0,0),[n,o,a,i])}function ve(){self!==top&&X("a[href^=http]").forEach(t=>{t.target="_blank",t.rel="noopener"}),document.addEventListener("click",t=>{let e=t.target.closest(".i>button");if(X(".i>button[aria-expanded=true]").forEach(o=>{o!==e&&o.setAttribute("aria-expanded","false")}),e){let o=e.getAttribute("aria-expanded")!=="true";if(e.setAttribute("aria-expanded",o),o){let a=e.nextElementSibling;a.style.marginLeft="0px";let i=a.getBoundingClientRect(),l=12,c=0;i.left<l?c=l-i.left:i.right>innerWidth-l&&(c=innerWidth-l-i.right),a.style.marginLeft=c+"px"}}t.target.closest("[data-get]")&&d("dialog.get").showModal(),(t.target.matches("dialog.get")||t.target.closest("[data-close]"))&&d("dialog.get").close()}),document.addEventListener("keydown",t=>{t.key==="Escape"&&X(".i>button[aria-expanded=true]").forEach(e=>e.setAttribute("aria-expanded","false"))})}var Pe=[["Documents","#5B8DEF",`pdf	PDF document	255044462d	4
docx	Word document	504b0304	3
xlsx	Excel workbook	504b0304	3
pptx	PowerPoint presentation	504b0304	3
epub	EPUB ebook	504b0304	3
odt	OpenDocument text	504b0304	3
rtf	Rich Text Format	7b5c727466	4
docm	Word macro-enabled document	504b0304	3
odp	OpenDocument presentation	504b0304	3
ods	OpenDocument spreadsheet	504b0304	3
ppsx	PowerPoint slide show	504b0304	3
xlsm	Excel macro-enabled workbook	504b0304	3
abw	AbiWord document		2
acsm	Adobe Content Server Message		2
aux	LaTeX auxiliary file		2
bbl	BibTeX generated bibliography		2
book	Adobe FrameMaker document	3c4d616b657246696c65	2
dbk	DocBook document		2
dita	DITA topic		2
ditamap	DITA topic		2
ditaval	DITA topic		2
docbook	DocBook document		2
enex	Evernote export		2
fb2	FictionBook 2		2
fb2.zip	FictionBook 2		2
fbz	FictionBook 2		2
fm	Adobe FrameMaker document	3c4d616b657246696c65	2
fodp	Flat OpenDocument presentation		2
fods	Flat OpenDocument spreadsheet		2
fodt	Flat OpenDocument text		2
gdoc	Google Docs shortcut		2
gsheet	Google Sheets shortcut		2
gslides	Google Slides shortcut		2
hhc	HTML Help project		2
hhk	HTML Help project		2
hhp	HTML Help project		2
icml	InCopy Markup Language		2
ins	LaTeX installer script		2
leo	Leo outline		2
lyx	LyX document	234c7958	2
mif	FrameMaker Interchange Format	3c4d494646696c65	2
mml	MathML file		2
mpx	Microsoft Project exchange		2
mup	MindMup mind map		2
opf	Open Packaging Format		2
ps	PostScript	25215053	2
rnw	Sweave / knitr document		2
sla	Scribus document		2
slk	SYLK spreadsheet	49443b50	2
snw	Sweave / knitr document		2
sylk	SYLK spreadsheet	49443b50	2
taskpaper	TaskPaper outline		2
vdx	Visio XML drawing		2
xdp	XML Data Package (XFA)		2
xfdf	XML Forms Data Format		2
123	Lotus 1-2-3 SmartSuite spreadsheet		1
602	Software602 Text		1
azw	Kindle AZW ebook	60@424f4f4b4d4f4249	1
azw3	Kindle KF8 ebook	60@424f4f4b4d4f4249	1
chi	Compiled HTML Help	49545346	1
chm	Compiled HTML Help	49545346	1
cptx	Adobe Captivate project		1
cwk	AppleWorks		1
djv	DjVu document	41542654464f524d........	1
djvu	DjVu document	41542654464f524d........	1
doc	Word 97-2003 document	d0cf11e0a1b11ae1	1
dotm	Word macro-enabled template	504b0304	1
dotx	Word template	504b0304	1
dvi	TeX DVI	f702018392c01c3b0000	1
elp	eXeLearning package		1
fdf	PDF Forms Data Format	254644462d	1
gnumeric	Gnumeric spreadsheet		1
h5p	H5P interactive content		1
hlp	Windows Help	3f5f0300	1
htmlz	HTML zip ebook		1
hwp	Hancom Hangul document	d0cf11e0a1b11ae1	1
hwpx	Hancom Hangul XML document	504b0304	1
ibooks	Apple iBooks Author book	504b0304	1
idml	InDesign Markup Language	504b0304	1
imscc	IMS Common Cartridge		1
indb	Adobe InDesign document	0606edf5d81d46e5bd31efe7	1
indd	Adobe InDesign document	0606edf5d81d46e5bd31efe7	1
indl	Adobe InDesign document	0606edf5d81d46e5bd31efe7	1
indt	Adobe InDesign document	0606edf5d81d46e5bd31efe7	1
itmz	iThoughts mind map		1
jex	Joplin export archive		1
jtd	Ichitaro document		1
jtt	Ichitaro document		1
key	Apple Keynote presentation	504b0304	1
kf8	Kindle KF8 ebook	60@424f4f4b4d4f4249	1
kfx	Kindle KFX ebook		1
kth	Apple Keynote presentation	504b0304	1
kwd	Calligra Words / KWord document	504b0304	1
lit	Microsoft Reader ebook	49544f4c49544c53	1
lrf	Sony Reader LRF ebook	4c00520046000000	1
lwp	Lotus Word Pro document		1
mbz	Moodle backup		1
mcw	MacWrite/Word for Mac		1
mindnode	MindNode mind map		1
mmap	MindManager map	504b0304	1
mobi	Mobipocket ebook	60@424f4f4b4d4f4249	1
mpp	Microsoft Project plan	d0cf11e0a1b11ae1	1
mpt	Microsoft Project plan	d0cf11e0a1b11ae1	1
mshc	Microsoft Help Viewer content	504b0304	1
mw	MacWrite/Word for Mac		1
nmbtemplate	Apple Numbers spreadsheet	504b0304	1
nsx	Synology Note Station export		1
numbers	Apple Numbers spreadsheet	504b0304	1
odc	OpenDocument chart	504b0304	1
odf	OpenDocument formula	504b0304	1
odft	OpenDocument formula template		1
odm	OpenDocument master document	504b0304	1
ofd	OFD fixed-layout document	504b0304	1
one	OneNote notebook section	e4525c7b8cd8a74daeb15378	1
onepkg	OneNote package		1
onetoc2	OneNote table of contents		1
oth	OpenDocument HTML template	504b0304	1
otp	OpenDocument presentation template	504b0304	1
ots	OpenDocument spreadsheet template	504b0304	1
ott	OpenDocument text template	504b0304	1
oxps	OpenXPS document	504b0304	1
oxt	OpenOffice extension		1
p65	Adobe PageMaker document		1
pages	Apple Pages document	504b0304	1
pages-tef	Apple Pages document	504b0304	1
pdb	Palm database	60@5445587452454164	1
pm3	Adobe PageMaker document		1
pm4	Adobe PageMaker document		1
pm5	Adobe PageMaker document		1
pm6	Adobe PageMaker document		1
pmd	Adobe PageMaker document		1
potm	PowerPoint macro-enabled template	504b0304	1
potx	PowerPoint template	504b0304	1
ppa	PowerPoint 97-2003 presentation	d0cf11e0a1b11ae1	1
ppam	PowerPoint add-in	504b0304	1
pps	PowerPoint 97-2003 presentation	d0cf11e0a1b11ae1	1
ppsm	PowerPoint macro-enabled slide show	504b0304	1
ppt	PowerPoint 97-2003 presentation	d0cf11e0a1b11ae1	1
pptm	PowerPoint macro-enabled presentation	504b0304	1
prz	Lotus Freelance Graphics presentation		1
pub	Publisher document	d0cf11e0a1b11ae1	1
qpw	Quattro Pro spreadsheet		1
qxd	QuarkXPress document		1
qxp	QuarkXPress document		1
qxt	QuarkXPress document		1
rp	Axure RP prototype		1
sam	Ami Pro document		1
sdc	StarCalc spreadsheet	d0cf11e0a1b11ae1	1
sdd	StarImpress presentation	d0cf11e0a1b11ae1	1
sdocx	Samsung Notes document		1
sdp	StarImpress presentation	d0cf11e0a1b11ae1	1
sdw	StarWriter document	d0cf11e0a1b11ae1	1
sgl	StarWriter document	d0cf11e0a1b11ae1	1
sgv	StarOffice graphic		1
shw	Corel Presentations slide show		1
sldx	PowerPoint slide	504b0304	1
smf	StarMath formula		1
smmx	SimpleMind mind map		1
snb	Shanda Bambook ebook		1
stc	OpenOffice.org 1.x Calc template		1
sti	OpenOffice.org 1.x Impress template		1
story	Articulate Storyline project		1
stw	OpenOffice.org 1.x Writer template		1
sxc	OpenOffice.org 1.x Calc	504b0304	1
sxg	OpenOffice.org 1.x master document		1
sxi	OpenOffice.org 1.x Impress	504b0304	1
sxm	OpenOffice.org 1.x Math	504b0304	1
sxw	OpenOffice.org 1.x Writer	504b0304	1
tcr	TCR compressed ebook		1
textpack	TextBundle compressed		1
thmx	Office theme	504b0304	1
txtz	Text zip ebook		1
umd	Universal Mobile Document ebook	899b9ade	1
vor	StarWriter document	d0cf11e0a1b11ae1	1
vsd	Visio drawing (legacy)	d0cf11e0a1b11ae1	1
vsdm	Visio macro-enabled drawing	504b0304	1
vsdx	Visio drawing	504b0304	1
vss	Visio drawing (legacy)	d0cf11e0a1b11ae1	1
vssx	Visio stencil	504b0304	1
vst	Visio drawing (legacy)	d0cf11e0a1b11ae1	1
vstx	Visio template	504b0304	1
vym	View Your Mind map		1
wb1	Quattro Pro spreadsheet		1
wb2	Quattro Pro spreadsheet		1
wb3	Quattro Pro spreadsheet		1
wbk	Word backup document		1
wdb	Microsoft Works database		1
wiz	Word wizard		1
wk1	Lotus 1-2-3 worksheet (WK1)	0000020006040600	1
wk3	Lotus 1-2-3 worksheet (WK3)	00001a0000100400	1
wk4	Lotus 1-2-3 worksheet (WK4)	00001a0002100400	1
wks	Lotus 1-2-3 / Works spreadsheet		1
wp	WordPerfect document	ff575043	1
wp4	WordPerfect document	ff575043	1
wp5	WordPerfect document	ff575043	1
wp6	WordPerfect document	ff575043	1
wpd	WordPerfect document	ff575043	1
wpp	WordPerfect document	ff575043	1
wps	Microsoft Works word processor	d0cf11e0a1b11ae1	1
wpt	WordPerfect document	ff575043	1
wq1	Quattro Pro spreadsheet		1
wq2	Quattro Pro spreadsheet		1
wr1	Lotus Symphony worksheet		1
wr2	Lotus Symphony worksheet		1
wri	Windows Write document	31be000000ab	1
wrk	Lotus Symphony worksheet		1
ws4	WordStar document		1
ws5	WordStar document		1
ws6	WordStar document		1
ws7	WordStar document		1
xdv	Extended DVI (XeTeX)		1
xla	Excel 97-2003 workbook	d0cf11e0a1b11ae1	1
xlam	Excel add-in	504b0304	1
xlb	Excel toolbar settings		1
xlc	Excel chart / macro sheet		1
xlk	Excel backup workbook		1
xlm	Excel chart / macro sheet		1
xlr	Microsoft Works spreadsheet		1
xls	Excel 97-2003 workbook	d0cf11e0a1b11ae1	1
xlsb	Excel binary workbook	504b0304	1
xlt	Excel 97-2003 workbook	d0cf11e0a1b11ae1	1
xltm	Excel macro-enabled template	504b0304	1
xltx	Excel template	504b0304	1
xlw	Excel 97-2003 workbook	d0cf11e0a1b11ae1	1
xmind	XMind mind map	504b0304	1
xoj	Xournal notes		1
xopp	Xournal++ notes		1
xps	XPS document	504b0304	1
zabw	AbiWord compressed document		1`],["Pictures","#F0657A",`jpg	JPEG image	ffd8ff	4
png	PNG image	89504e470d0a1a0a	4
gif	GIF image	474946383761	4
webp	WebP image	52494646	4
svg	Scalable Vector Graphics	3c737667	4
heic	HEIF / HEIC image	4@6674797068656963	3
tiff	TIFF image	49492a00	4
psd	Photoshop document	384250530001	4
dng	Adobe Digital Negative		3
cr2	Canon RAW 2	49492a00........4352	3
nef	Nikon RAW		3
arw	Sony Alpha RAW		3
avif	AVIF image	4@6674797061766966	4
bmp	Windows bitmap	424d	4
ico	Windows icon	00000100	4
apng	Animated PNG		4
cur	Windows cursor	00000200	4
exr	OpenEXR	762f3101	4
hdr	Radiance HDR	233f52414449414e4345	4
jfif	JPEG image	ffd8ff	4
jpe	JPEG image	ffd8ff	4
jpeg	JPEG image	ffd8ff	4
jxl	JPEG XL	0000000c4a584c200d0a870a	4
pcd	Kodak Photo CD		4
psb	Photoshop large document	384250530002	4
tga	Truevision TGA		4
tif	TIFF image	49492a00	4
3fr	Hasselblad 3F RAW		3
cr3	Canon RAW 3	4@6674797063727820	3
crw	Canon CIFF RAW	49491a000000484541504343	3
dcr	Kodak DCR RAW		3
erf	Epson RAW		3
heif	HEIF / HEIC image	4@6674797068656963	3
iiq	Phase One RAW		3
kdc	Kodak RAW		3
mrw	Minolta RAW	004d524d	3
nrw	Nikon Coolpix RAW		3
odg	OpenDocument drawing	504b0304	3
orf	Olympus RAW	4949524f	3
pef	Pentax RAW		3
raf	Fujifilm RAW	46554a4946494c4d4343442d	3
rw2	Panasonic RAW 2	49495500	3
rwl	Leica RAW		3
sketch	Sketch document		3
sr2	Sony RAW 2		3
srf	Sony RAW		3
srw	Samsung RAW		3
x3f	Sigma X3F	464f5662	3
xd	Adobe XD		3
aae	Apple Photos adjustments		2
dio	diagrams.net diagram		2
drawio	diagrams.net diagram		2
excalidraw	Excalidraw drawing		2
fig	Xfig drawing	234649472033	2
fodg	Flat OpenDocument drawing		2
gpl	GIMP palette	47494d502050616c65747465	2
hpg	HP-GL plot		2
hpgl	HP-GL plot		2
pp3	RawTherapee processing profile		2
xbm	X11 bitmap		2
xpm	X11 pixmap	2f2a2058504d202a2f	2
8ba	Photoshop plugin		1
8be	Photoshop plugin		1
8bf	Photoshop plugin		1
8bi	Photoshop plugin		1
abr	Photoshop brushes, styles and actions		1
aco	Photoshop swatches and color tables		1
acorn	Acorn image		1
act	Photoshop swatches and color tables		1
acv	Photoshop swatches and color tables		1
afdesign	Affinity Designer		1
afphoto	Affinity Photo		1
afpub	Affinity Publisher		1
ai	Adobe Illustrator		1
ait	Adobe Illustrator template		1
ani	Animated cursor	52494646	1
ans	ANSI art		1
ansi	ANSI art		1
ari	ARRI RAW image		1
arq	Sony Pixel-Shift RAW		1
arx	ARRIRAW		1
ase	Aseprite sprite	4@e0a5	1
aseprite	Aseprite sprite	4@e0a5	1
asl	Photoshop brushes, styles and actions		1
astc	ASTC texture	13aba15c	1
atn	Photoshop brushes, styles and actions		1
avifs	AVIF image	4@6674797061766966	1
basis	Basis Universal texture		1
bay	Casio RAW		1
blp	Blizzard texture	424c5031	1
bpg	Better Portable Graphics	425047fb	1
cal	CALS raster		1
cals	CALS raster		1
cdr	CorelDRAW	52494646	1
cdt	CorelDRAW	52494646	1
cdu	C64 CDU-Paint image		1
cgm	Computer Graphics Metafile		1
cin	Cineon image	802a5fd7	1
cine	Phantom Cine video		1
clip	Clip Studio Paint	4353464348554e4b	1
cmx	Corel Presentation Exchange		1
cof	Capture One settings		1
comask	Capture One settings		1
cos	Capture One / DxO sidecar		1
cot	Capture One settings		1
crm	Canon Cinema RAW Light		1
cs1	Sinar CaptureShop RAW		1
csf	Photoshop swatches and color tables		1
ctg	Canon catalog		1
cut	Dr. Halo CUT		1
dc2	Kodak DC25 image		1
dcs	Kodak DCS RAW		1
dcx	Multi-page PCX	b168de3a	1
dd	C64 Doodle		1
dds	DirectDraw Surface	44445320	1
dib	Device-independent bitmap		1
doo	Atari Doodle		1
dop	Capture One / DxO sidecar		1
dpx	Digital Picture Exchange	53445058	1
drf	Kodak DC50 RAW		1
dxo	DxO ONE RAW image		1
ecw	ECW wavelet image		1
eip	Phase One enhanced image package		1
emf	Enhanced Metafile	01000000	1
emz	Compressed EMF		1
epi	Encapsulated PostScript	252150532d41646f62652d33	1
eps	Encapsulated PostScript	252150532d41646f62652d33	1
epsf	Encapsulated PostScript	252150532d41646f62652d33	1
epsi	Encapsulated PostScript	252150532d41646f62652d33	1
ept	Encapsulated PostScript	252150532d41646f62652d33	1
ff	Farbfeld image	6661726266656c64	1
fff	Hasselblad / Imacon FFF		1
fla	Adobe Animate		1
flif	Free Lossless Image Format	464c4946	1
fpx	FlashPix		1
gbr	GIMP brush	20@47494d50	1
gih	GIMP brush pipe		1
gpr	GoPro RAW		1
ham	Amiga HAM image		1
hdp	JPEG XR	4949bc01	1
heics	HEIF / HEIC image	4@6674797068656963	1
heifs	HEIF / HEIC image	4@6674797068656963	1
hif	HEIF / HEIC image	4@6674797068656963	1
icb	Truevision TGA		1
icc	ICC color profile	36@61637370	1
icm	ICC color profile	36@61637370	1
icns	Apple icon	69636e73	1
iff	Interchange File Format	464f524d	1
ilbm	Amiga ILBM image	464f524d	1
info	Amiga icon	e3100001	1
int	Silicon Graphics image		1
inta	Silicon Graphics image		1
j2c	JPEG 2000 codestream	ff4fff51	1
j2k	JPEG 2000 codestream	ff4fff51	1
jb2	JBIG2 image	974a42320d0a1a0a	1
jbg	JBIG image		1
jbig	JBIG image		1
jbig2	JBIG2 image	974a42320d0a1a0a	1
jfi	JPEG image	ffd8ff	1
jls	JPEG-LS	ffd8fff7	1
jng	JPEG Network Graphics	8b4a4e470d0a1a0a	1
jp2	JPEG 2000	0000000c6a5020200d0a870a	1
jpc	JPEG 2000 codestream	ff4fff51	1
jpf	JPEG 2000	0000000c6a5020200d0a870a	1
jps	JPEG stereo image		1
jpx	JPEG 2000	0000000c6a5020200d0a870a	1
jxr	JPEG XR	4949bc01	1
k25	Kodak DC25 RAW		1
kc2	Kodak DCS Pro RAW		1
kla	Koala Painter C64		1
koa	Koala Painter C64		1
kra	Krita document		1
ktx	Khronos texture	ab4b5458203131bb0d0a1a0a	1
ktx2	Khronos texture 2	ab4b5458203230bb0d0a1a0a	1
lbm	Amiga ILBM image	464f524d	1
lrcat	Lightroom catalog/template		1
lrdata	Lightroom previews		1
lrprev	Lightroom previews		1
lrtemplate	Lightroom catalog/template		1
macpaint	MacPaint image		1
mdc	Minolta RD-175 RAW		1
mdp	MediBang Paint		1
mef	Mamiya RAW		1
mng	Multiple-image Network Graphics	8a4d4e470d0a1a0a	1
mos	Leaf RAW		1
mpo	Multi-Picture Object		1
mrsid	MrSID raster	6d736964	1
mtv	MTV raytracer image		1
neo	Atari NEOchrome		1
ocp	C64 Art Studio		1
odi	OpenDocument image	504b0304	1
ora	OpenRaster		1
otg	OpenDocument drawing template	504b0304	1
pam	Portable arbitrary map	50370a	1
pat	GIMP pattern	20@47504154	1
pbm	Portable bitmap		1
pc1	Atari DEGAS		1
pc3	Atari DEGAS		1
pct	Apple PICT		1
pcx	PC Paintbrush		1
pdd	PhotoDeluxe / Photoshop legacy image	38425053	1
pdn	Paint.NET image	50444e33	1
pds	NASA PDS image		1
penpot	Penpot file		1
pfm	Portable float map		1
pfr	Paint Shop Pro image	5061696e742053686f702050	1
pgf	Progressive Graphics File		1
pgm	Portable graymap		1
pi1	Atari DEGAS		1
pi2	Atari DEGAS		1
pi3	Atari DEGAS		1
pic	Apple PICT		1
pict	Apple PICT		1
pix	Alias PIX image		1
pixelmator	Pixelmator document		1
pkm	ETC texture (PKM)	504b4d20	1
pnm	Portable anymap		1
pntg	MacPaint image		1
ppm	Portable pixmap		1
procreate	Procreate canvas		1
psdc	Photoshop template / cloud document		1
psdt	Photoshop template / cloud document		1
psp	Paint Shop Pro image	5061696e742053686f702050	1
pspimage	Paint Shop Pro image	5061696e742053686f702050	1
psptube	Paint Shop Pro image	5061696e742053686f702050	1
ptg	ArtRage painting		1
pvr	PowerVR texture	50565203	1
pxm	Pixelmator document		1
pxn	Logitech Pixtura RAW		1
pxr	Pixar picture		1
qoi	Quite OK Image	716f6966	1
ras	Sun raster	59a66a95	1
raw	Generic RAW image		1
rdc	RED camera clip		1
rgb	Silicon Graphics image		1
rgba	Silicon Graphics image		1
rgbe	Radiance HDR	233f52414449414e4345	1
rla	Wavefront RLA image		1
rle	Utah RLE image		1
rpgmvp	RPG Maker MV encrypted image	5250474d56000000	1
rwz	Rawzor RAW		1
sai	PaintTool SAI		1
sai2	PaintTool SAI 2		1
sc5	MSX2 screen		1
sc7	MSX2 screen		1
sc8	MSX2 screen		1
sca	MSX2 screen		1
sda	StarDraw drawing	d0cf11e0a1b11ae1	1
sfw	SeattleFilmWorks image		1
sgi	Silicon Graphics image		1
six	Sixel graphics		1
sixel	Sixel graphics		1
sun	Sun raster	59a66a95	1
svgz	Compressed SVG		1
sxd	OpenOffice.org 1.x Draw	504b0304	1
targa	Truevision TGA		1
thm	Camera thumbnail		1
tim	PlayStation TIM texture		1
tn1	Atari Tiny		1
tn2	Atari Tiny		1
tn3	Atari Tiny		1
tny	Atari Tiny		1
tvp	TVPaint project		1
tvpp	TVPaint project		1
vbr	GIMP brush pipe		1
vda	Truevision TGA		1
vectornator	Linearity Curve		1
vic	VICAR image	4c424c53495a453d	1
vicar	VICAR image	4c424c53495a453d	1
vrimg	V-Ray image		1
vtf	Valve Texture Format	56544600	1
wbm	Wireless bitmap		1
wbmp	Wireless bitmap		1
wdp	JPEG XR	4949bc01	1
wmf	Windows Metafile	d7cdc69a	1
wmz	Compressed WMF		1
wpg	WordPerfect Graphics	ff575043	1
xb	XBIN text art	5842494e1a	1
xbin	XBIN text art	5842494e1a	1
xcf	GIMP image	67696d702078636620	1
xfl	Adobe Animate		1
xwd	X Window Dump		1`],["Video","#6B78E0",`mp4	MPEG-4 video	4@66747970	4
webm	WebM video		4
mov	QuickTime movie	4@6674797071742020	4
mkv	Matroska video	1a45dfa3	4
avi	AVI video	52494646	4
srt	SubRip subtitles		4
vtt	WebVTT	574542565454	4
3g2	3GPP2 video	4@66747970336732	4
3gp	3GPP video	4@66747970336770	4
asf	Advanced Systems Format	3026b2758e66cf11a6d900aa	4
ass	Advanced SubStation Alpha	5b53637269707420496e666f	4
f4v	Flash MP4 video	4@6674797046345620	4
flv	Flash video	464c5601	4
m2ts	Blu-ray / AVCHD transport stream	47	4
m4v	iTunes video	4@667479704d345620	4
mpeg	MPEG program stream	000001ba	4
mpg	MPEG program stream	000001ba	4
ogm	Ogg Media		4
ogv	Ogg video	4f676753	4
ssa	SubStation Alpha		4
sub	MicroDVD / VobSub subtitles		4
vob	DVD video object		4
wmv	Windows Media Video		4
3dl	3D LUT		2
ale	Avid Log Exchange		2
aqt	AQTitle subtitles		2
dfxp	Timed Text Markup Language		2
edl	Edit decision list		2
fcpxml	Final Cut Pro XML		2
gizmo	Nuke script		2
idx	VobSub index	2320566f6253756220696e64	2
jss	JACOsub subtitles		2
kdenlive	Kdenlive project		2
look	Color look file		2
lrc	LRC lyrics		2
mlt	MLT XML project		2
motn	Apple Motion project		2
mpd	MPEG-DASH manifest		2
mpl	MPL2 subtitles		2
nk	Nuke script		2
otio	OpenTimelineIO timeline		2
pjs	Phoenix Japanimation Society subtitles		2
rt	RealText subtitles		2
sami	SAMI subtitles		2
sbv	YouTube SBV subtitles		2
scc	Scenarist Closed Captions	5363656e61726973745f5343	2
smi	SAMI subtitles		2
ttml	Timed Text Markup Language		2
usf	Universal Subtitle Format		2
264	Raw H.264 stream		1
265	Raw H.265/HEVC stream		1
3gpp	3GPP video	4@66747970336770	1
3gpp2	3GPP2 video	4@66747970336732	1
aaf	Advanced Authoring Format		1
aep	Adobe After Effects project	52494658	1
aepx	Adobe After Effects project	52494658	1
aet	After Effects template		1
amv	AMV video		1
av1	AV1 Open Bitstream Units		1
bik	Bink video		1
bk2	Bink video		1
braw	Blackmagic RAW		1
dif	DV video		1
divx	DivX video		1
drc	Dirac video	42424344	1
drp	DaVinci Resolve project archive		1
dv	DV video		1
dvr-ms	Windows Media Center recording		1
evo	HD DVD evolution object		1
fcp	Final Cut Pro 7 project		1
fcpbundle	Final Cut Pro X library		1
ffx	After Effects animation preset	52494658	1
flc	Autodesk FLIC animation		1
fli	Autodesk FLIC animation		1
gxf	General Exchange Format video		1
h264	Raw H.264 stream		1
h265	Raw H.265/HEVC stream		1
hevc	Raw H.265/HEVC stream		1
ifo	DVD video info	445644564944454f	1
imovieproj	iMovie project		1
isma	Smooth Streaming video		1
ismv	Smooth Streaming video		1
ivf	IVF video	444b4946	1
lrv	GoPro low-resolution video		1
m1v	MPEG video elementary stream	000001b3	1
m2p	MPEG-2 program stream		1
m2t	MPEG transport stream	47	1
m2v	MPEG video elementary stream	000001b3	1
m4s	MPEG-DASH media segment		1
mjpeg	Raw Motion JPEG stream		1
mjpg	Raw Motion JPEG stream		1
mk3d	Matroska 3D video		1
mks	Matroska subtitles		1
mogrt	Motion Graphics template		1
mp4v	MPEG-4 video	4@66747970	1
mpe	MPEG program stream	000001ba	1
mpg4	MPEG-4 video	4@66747970	1
mpv	MPEG program stream	000001ba	1
mxf	Material Exchange Format	060e2b34020501010d010201	1
nsv	Nullsoft Streaming Video	4e535666	1
nut	NUT container		1
obu	AV1 Open Bitstream Units		1
omf	Open Media Framework		1
pclx	Pencil2D animation		1
prproj	Adobe Premiere Pro project		1
qt	QuickTime movie	4@6674797071742020	1
r3d	RED RAW video	4@52454432	1
rm	RealMedia	2e524d46	1
rmvb	RealMedia variable bitrate		1
roq	Quake III RoQ video		1
sfg	Synfig animation		1
sif	Synfig animation		1
sifz	Synfig animation		1
smk	Smacker video	534d4b32	1
sup	Blu-ray PGS subtitles		1
tnz	OpenToonz scene		1
tp	MPEG transport stream	47	1
trp	MPEG transport stream	47	1
usm	CRI Sofdec video	43524944	1
veg	Sony Vegas project		1
vpj	VideoPad project		1
vro	DVD-VR video object		1
wtv	Windows Recorded TV	b7d800203749da11a64e0007	1
wve	Wondershare Filmora project		1
xstage	Toon Boom Harmony project		1
y4m	YUV4MPEG2 video	595556344d50454732	1`],["Sound and music","#3FBF7F",`mp3	MP3 audio	494433	4
wav	WAVE audio	52494646	4
flac	FLAC audio	664c6143	4
ogg	Ogg container	4f676753	4
m4a	MPEG-4 audio	4@667479704d344120	4
opus	Opus audio	4f676753	4
mid	MIDI	4d546864	1
aac	AAC audio (ADTS)		4
aif	AIFF audio	464f524d	4
aifc	AIFF-C compressed audio	464f524d	4
aiff	AIFF audio	464f524d	4
amr	AMR narrowband audio	2321414d520a	4
caf	Core Audio Format	63616666	4
cue	CUE sheet		4
m3u	M3U playlist	234558544d3355	4
m3u8	M3U8 / HLS playlist		4
mka	Matroska audio		4
oga	Ogg audio		4
pls	PLS playlist	5b706c61796c6973745d	4
weba	WebM audio		4
wma	Windows Media Audio		4
abc	ABC notation		2
ardour	Ardour session		2
asx	Windows Media redirector		2
aup	Audacity legacy project		2
aupreset	Audio Unit preset		2
b4s	Winamp 3 playlist		2
bww	Bagpipe Music Writer		2
ily	LilyPond score		2
ly	LilyPond score		2
mei	Music Encoding Initiative		2
mmp	LMMS project		2
mpcpl	Media Player Classic playlist		2
mscx	MuseScore score		2
musicxml	MusicXML		2
nml	Traktor collection		2
nwctxt	NoteWorthy Composer text	214e6f7465576f7274687943	2
pd	Pure Data patch	234e2063616e766173	2
pd_darwin	Pure Data patch	234e2063616e766173	2
rpp	REAPER project	3c5245415045525f50524f4a	2
sesx	Adobe Audition session		2
sfz	SFZ instrument		2
vital	Vital synth preset		2
vitalbank	Vital synth preset		2
vitaltable	Vital synth preset		2
wax	Windows Media redirector		2
wpl	Windows Media Player playlist	3c3f77706c	2
wvx	Windows Media redirector		2
xspf	XSPF playlist		2
2sf	Nintendo DS sound format	50534624	1
3ga	3GPP audio		1
669	Composer 669 module		1
8svx	IFF 8SVX audio	464f524d	1
a2m	AdLib Tracker 2 module	5f41326d6f64756c655f	1
a3k	Akai S3000 program		1
a3p	Akai S3000 program		1
a3s	Akai S3000 program		1
aa	Audible audiobook (AA)	4@57907536	1
aa3	Sony ATRAC audio (OpenMG)		1
aax	Audible audiobook (AAX)		1
ac3	Dolby Digital (AC-3)		1
acb	CRI ADX2 cue sheet	40555446	1
adts	AAC audio (ADTS)		1
adx	CRI ADX audio		1
akp	Akai S5000/S6000 program		1
alp	Ableton Live pack		1
als	Ableton Live Set		1
ams	Velvet Studio tracker module	414d53686472	1
amxd	Max for Live device	616d7066	1
ape	Monkey's Audio	4d414320	1
at3	Sony ATRAC audio (OpenMG)		1
au	Sun/NeXT audio	2e736e64	1
aup3	Audacity 3 project		1
avr	Audio Visual Research sound	32424954	1
awb	AMR wideband audio	2321414d522d57420a	1
ay	ZX Spectrum AY music	5a584159454d554c	1
band	GarageBand project		1
bank	FMOD sound bank	52494646	1
bnk	Wwise SoundBank	424b4844	1
bun	Cakewalk bundle		1
bwclip	Bitwig clip		1
bwf	WAVE audio	52494646	1
bwpreset	Bitwig preset		1
bwproject	Bitwig Studio project	42745767	1
capx	capella score		1
cmf	Creative Music File	43544d46	1
cpr	Cubase project		1
cwb	Cakewalk project		1
cwp	Cakewalk project		1
cwt	Cakewalk template		1
d00	EdLib tracker module		1
dbm	DigiBooster Pro module	44424d30	1
dff	DSDIFF audio	46524d38	1
dls	Downloadable Sounds	52494646	1
dmf	X-Tracker module	44444d46	1
dro	DOSBox raw OPL capture	44425241574f504c	1
dsf	DSD Stream File	44534420	1
dsm	Digital Sound Module		1
eac3	Dolby Digital Plus (E-AC-3)		1
ec3	Dolby Digital Plus (E-AC-3)		1
ens	Reaktor ensemble		1
far	Farandole Composer module	464152fe	1
flp	FL Studio project	464c6864	1
fpl	foobar2000 playlist		1
fsb	FMOD Sample Bank	46534235	1
fxb	VST bank	43636e4b	1
fxp	VST single preset	43636e4b	1
gbs	Game Boy Sound	47425301	1
gdm	General Digital Music module	47444dfe	1
gig	GigaStudio instrument		1
gp	Guitar Pro 7+		1
gp3	Guitar Pro 3	1@464943484945522047554954	1
gp4	Guitar Pro 4	1@464943484945522047554954	1
gp5	Guitar Pro 5	1@464943484945522047554954	1
gsf	Game Boy Advance sound format	50534622	1
gsm	GSM 06.10 audio		1
gym	Genesis YM2612 log	47594d58	1
hca	CRI HCA audio	48434100	1
hes	PC Engine HES sound	4845534d	1
imf	Imago Orpheus module	60@494d3130	1
ircam	IRCAM sound file	64a30100	1
it	Impulse Tracker module	494d504d	1
j2b	Jazz Jackrabbit 2 music	4d555345	1
kar	MIDI	4d546864	1
kss	MSX KSS sound	4b534343	1
laa	LucasArts AdLib music		1
logic	Logic Pro project		1
logicx	Logic Pro project		1
m2a	MPEG Audio Layer II		1
m4b	MPEG-4 audiobook	4@667479704d344220	1
m4p	iTunes protected audio		1
m4r	iPhone ringtone		1
maxproj	Max project		1
mdat	TFMX module	54464d58	1
med	OctaMED module		1
midi	MIDI	4d546864	1
mini2sf	Nintendo DS sound format	50534624	1
minigsf	Game Boy Advance sound format	50534622	1
minincsf	Nitro Composer sound format	50534625	1
minipsf	PlayStation Sound Format	50534601	1
minipsf2	PlayStation 2 Sound Format	50534602	1
minissf	Saturn sound format	50534611	1
mlp	Meridian Lossless Packing / TrueHD		1
mmf	Yamaha SMAF	4d4d4d44	1
mmpz	LMMS compressed project		1
mo3	MO3 compressed module		1
mod	ProTracker module		1
mogg	Multitrack Ogg (Rock Band)		1
mp+	Musepack	4d50434b	1
mp1	MPEG Audio Layer I		1
mp2	MPEG Audio Layer II		1
mpa	MPEG Audio Layer II		1
mpc	Musepack	4d50434b	1
mptm	OpenMPT module		1
mscz	MuseScore compressed score		1
mt2	MadTracker module	4d543230	1
mtm	MultiTracker module	4d544d10	1
mtp	MadTracker module	4d543230	1
mus	Finale legacy score		1
musx	Finale score		1
mxl	Compressed MusicXML		1
ncsf	Nitro Composer sound format	50534625	1
ncw	Native Instruments compressed wave		1
nist	NIST SPHERE sound	4e4953545f3141	1
nkc	Kontakt resource container		1
nki	Kontakt instrument		1
nkm	Kontakt instrument		1
nks	Native Instruments NKS preset		1
nksf	Native Instruments NKS preset		1
nksn	Native Instruments NKS preset		1
nksr	Native Instruments NKS preset		1
nkx	Kontakt resource container		1
nmsv	Massive preset		1
npr	Nuendo project		1
nsf	NES Sound Format	4e45534d1a	1
nsfe	Extended NES Sound Format	4e534645	1
nwc	NoteWorthy Composer score		1
ofr	OptimFROG audio		1
okt	Oktalyzer module	4f4b5441534f4e47	1
oma	Sony ATRAC audio (OpenMG)		1
ove	Overture score		1
plm	Disorder Tracker 2 module	504c4d1a	1
psf2	PlayStation 2 Sound Format	50534602	1
psid	Commodore 64 SID music	50534944	1
psm	Protracker Studio module	50534d20	1
ptb	Power Tab	70746162	1
ptf	Pro Tools 7-9 session		1
ptm	PolyTracker module	44@50544d46	1
ptx	Pro Tools session		1
ra	RealAudio	2e7261fd	1
reason	Reason song		1
rf64	RF64 broadcast WAVE	52463634	1
rmi	RIFF MIDI	52494646	1
rns	Reason song (legacy)		1
rol	AdLib Visual Composer music		1
rpgmvo	RPG Maker MV encrypted audio		1
rsid	Commodore 64 RSID music	52534944	1
rsn	RAR-packed SPC set		1
s3m	ScreamTracker 3 module	44@5343524d	1
sap	Atari SAP music	5341500d0a	1
sc68	SC68 Atari ST/Amiga music	53433638204d757369632d66	1
scsyndef	SuperCollider synthdef	53436766	1
sd2	Sound Designer II		1
ses	Audition legacy session		1
sf	IRCAM sound file	64a30100	1
sf2	SoundFont 2	52494646	1
sf3	SoundFont 3 compressed		1
sfark	sfArk compressed SoundFont		1
sfk	Sound Forge peak file		1
shn	Shorten audio	616a6b67	1
sib	Sibelius score		1
sid	Commodore 64 SID music	50534944	1
smp	Sample Vision sample		1
snd	Sun/NeXT audio	2e736e64	1
sndh	Atari ST SNDH music		1
song	Studio One song		1
spc	SNES SPC700 sound	534e45532d53504337303020	1
sph	NIST SPHERE sound	4e4953545f3141	1
spx	Speex audio	4f676753	1
ssf	Saturn sound format	50534611	1
stm	ScreamTracker 2 module	20@2153637265616d21	1
symmod	Symphonie module		1
syx	MIDI SysEx dump		1
tak	Tom's lossless Audio Kompressor	7442614b	1
tbt	TabIt tablature		1
tef	TablEdit tablature		1
tfmx	TFMX module	54464d58	1
tg	TuxGuitar		1
thd	Meridian Lossless Packing / TrueHD		1
truehd	Meridian Lossless Packing / TrueHD		1
tta	True Audio	54544131	1
ult	UltraTracker module	4d41535f55547261636b5f56	1
umx	Unreal package music	c1832a9e	1
vgm	Video Game Music	56676d20	1
vgz	Compressed Video Game Music		1
voc	Creative Voice File	437265617469766520566f69	1
vstpreset	VST3 preset	56535433	1
vstsound	HALion VST Sound container		1
w64	Sony Wave64	726966662e91cf11a5d628db	1
wave	WAVE audio	52494646	1
wem	Wwise encoded media		1
wv	WavPack	7776706b	1
wvc	WavPack	7776706b	1
xm	FastTracker 2 module	457874656e646564204d6f64	1
xmf	Extensible Music Format	584d465f	1
xrns	Renoise song		1
xsb	XACT sound bank	5344424b	1
xwb	XACT Wave Bank	57424e44	1`],["3D, CAD and circuits","#E8583C",`glb	glTF Binary	676c5446	4
stl	STL		4
obj	Wavefront OBJ		4
dxf	AutoCAD DXF	4175746f4341442042696e61	4
step	STEP (ISO 10303-21)	49534f2d31303330332d3231	3
ply	Stanford PLY	706c790a	4
gltf	glTF		4
3mf	3D Manufacturing Format		4
fbx	Autodesk FBX	4b6179646172612046425820	4
dwg	AutoCAD Drawing	41433130	3
gcode	G-code		4
kicad_pcb	KiCad PCB	286b696361645f706362	2
3ds	3D Studio Mesh		4
amf	Additive Manufacturing File		4
dae	COLLADA		4
gco	G-code		4
lwo	LightWave Object	464f524d	4
usdz	USDZ		4
vrml	VRML	2356524d4c2056	4
wrl	VRML	2356524d4c2056	4
iges	IGES	72@5320202020202031	3
igs	IGES	72@5320202020202031	3
stp	STEP (ISO 10303-21)	49534f2d31303330332d3231	3
ac	AC3D Model	4143334462	2
asc	LTspice Schematic		2
asy	LTspice Symbol		2
brep	OpenCASCADE BRep		2
brp	OpenCASCADE BRep		2
bvh	Biovision Hierarchy	484945524152434859	2
cdb	Ansys APDL database		2
cir	SPICE Netlist		2
cnc	CNC program		2
def	Design Exchange Format		2
drd	Excellon Drill		2
drl	Excellon Drill		2
dsn	Specctra / OrCAD Design		2
edif	EDIF Netlist		2
exc	Excellon Drill		2
frd	CalculiX results		2
gbl	Gerber		2
gbo	Gerber		2
gbp	Gerber		2
gbrjob	Gerber Job File		2
ger	Gerber		2
gko	Gerber		2
gm1	Gerber		2
gtl	Gerber		2
gto	Gerber		2
gtp	Gerber		2
gts	Gerber		2
ifc	IFC		2
ifcxml	IFC XML		2
inp	Abaqus/CalculiX input		2
iv	Open Inventor scene	23496e76656e746f722056	2
kicad_mod	KiCad Footprint		2
kicad_prl	KiCad Project Local Settings		2
kicad_pro	KiCad Project		2
kicad_sch	KiCad Schematic	286b696361645f736368	2
kicad_sym	KiCad Symbol Library	286b696361645f73796d626f	2
kicad_wks	KiCad Drawing Sheet		2
lbrn	LightBurn Project		2
lbrn2	LightBurn Project		2
ldr	LDraw Part/Model		2
lef	Library Exchange Format		2
lvbitx	LabVIEW FPGA bitfile		2
lws	LightWave Scene	4c575343	2
ma	Maya ASCII		2
md5anim	Doom 3 MD5 Animation		2
md5mesh	Doom 3 MD5 Mesh	4d443556657273696f6e	2
mpf	Siemens CNC main program		2
mqo	Metasequoia model	4d657461736571756f696120	2
msh	Gmsh Mesh	244d657368466f726d6174	2
mtl	Wavefront Material		2
nas	Nastran bulk data		2
ned	OMNeT++ NED		2
net	Netlist		2
ngc	LinuxCNC G-code		2
off	Object File Format	4f46460a	2
p21	STEP (ISO 10303-21)	49534f2d31303330332d3231	2
pov	POV-Ray Scene		2
prjpcb	Altium Project		2
pts	PTS Point Cloud		2
qpf	Quartus settings		2
qsf	Quartus settings		2
rib	RenderMan RIB	232352656e6465724d616e20	2
sat	ACIS SAT		2
sbp	ShopBot Program		2
scad	OpenSCAD Script		2
sdf	Standard Delay Format		2
smd	Source Studiomdl Data		2
sp	SPICE netlist		2
spf	Siemens CNC main program		2
spi	SPICE netlist		2
spice	SPICE Netlist		2
stpx	STEPnc / STEP XML		2
tap	G-code		2
tsproj	Beckhoff TwinCAT project		2
ucf	UCF constraints		2
unv	I-DEAS Universal		2
usda	USD ASCII	237573646120	2
vcd	Value Change Dump		2
vpd	MikuMikuDance pose	566f63616c6f696420506f73	2
vti	VTK Image Data		2
vtm	VTK Image Data		2
vtu	VTK Unstructured Grid		2
x3d	X3D		2
x3dv	X3D Classic VRML	235833442056	2
x_t	Parasolid text transmit	2a2a4142434445464748494a	2
xdmf	XDMF		2
xef	Schneider Unity Pro export		2
xln	Excellon Drill		2
xmt_txt	Parasolid text transmit	2a2a4142434445464748494a	2
10o	Toyota embroidery		1
3dm	Rhino 3D Model	33442047656f6d6574727920	1
3dxml	3DXML		1
acd	Rockwell Studio 5000 project		1
aedt	Ansys Electronics Desktop		1
aedtz	Ansys Electronics Desktop		1
agdb	Ansys Workbench project		1
anme	Moho Anime Studio project		1
ansa	BETA ANSA		1
ap15	Siemens TIA Portal V15 project		1
ap16	Siemens TIA Portal V16 project		1
ap17	Siemens TIA Portal V17 project		1
ap18	Siemens TIA Portal V18 project		1
bgcode	Binary G-code	47434445	1
bgeo	Houdini geometry		1
binout	LS-DYNA		1
blend	Blender	424c454e444552	1
blend1	Blender	424c454e444552	1
br7	Bryce scene		1
brd	Eagle Board		1
c4d	Cinema 4D		1
cae	Abaqus CAE model		1
catdrawing	CATIA Drawing		1
catpart	CATIA Part		1
catproduct	CATIA Product		1
catshape	CATIA Shape		1
cbddlp	Chitubox Resin Slice		1
cdat	Ansys Fluent data		1
cgns	CGNS		1
cgr	CATIA Graphical Representation		1
ctb	Chitubox Resin Slice		1
ctl	LabVIEW VI	525352430d0a00..4c56494e	1
ctt	LabVIEW VI	525352430d0a00..4c56494e	1
cxp	Omron CX-Programmer project		1
d3plot	LS-DYNA		1
d3thdt	LS-DYNA		1
dft	Solid Edge Draft		1
dgn	MicroStation DGN		1
drw	Creo/Pro-E Drawing		1
dsa	DAZ Studio scene/user file		1
dsb	Barudan DSB embroidery		1
dsco	Ansys Workbench project		1
dsdb	Ansys Mechanical database		1
dse	DAZ Studio scene/user file		1
dsfinal	Dymola		1
dsin	Dymola		1
dsres	Dymola		1
dst	Tajima DST embroidery		1
dsz	ZSK DSZ embroidery		1
duf	DAZ Studio scene/user file		1
dwf	Design Web Format	284457462056	1
dwfx	Design Web Format XPS		1
dws	AutoCAD Drawing Standards		1
dwt	AutoCAD Drawing Template		1
dxb	AutoCAD DXB		1
dyn	LS-DYNA		1
e	Exodus II		1
e57	ASTM E57	4153544d2d453537	1
emd	Elna EMD embroidery		1
engd	Ansys Mechanical database		1
exii	Exodus II		1
exo	Exodus II		1
exp	Melco EXP embroidery		1
f06	Nastran output		1
f2d	Fusion Drawing		1
f3d	Fusion Design		1
fc2	Poser scene and library		1
fcstd	FreeCAD Document		1
fzz	Fritzing Project		1
gds	GDSII	00060002....	1
gds2	GDSII	00060002....	1
gdsii	GDSII	00060002....	1
gx2	Mitsubishi GX Works2 project		1
gxw	Mitsubishi GX Works project		1
hd2	Poser scene and library		1
hda	Houdini digital asset		1
hip	Houdini Scene		1
hiplc	Houdini Scene		1
hipnc	Houdini Scene		1
hm	HyperMesh		1
hr2	Poser scene and library		1
hus	Husqvarna Viking embroidery		1
hwc	HyperMesh		1
hwx	HyperMesh		1
iam	Inventor Assembly		1
ictemplate	iClone project		1
idw	Inventor Drawing		1
ifczip	IFC (zip)		1
ipn	Inventor Presentation		1
iproject	iClone project		1
ipt	Inventor Part		1
jef	Janome JEF embroidery		1
jnl	Abaqus CAE model		1
jt	JT (Siemens)		1
kpr	Keyence KV Studio project		1
lbr	Eagle Library		1
llb	LabVIEW project		1
lt2	Poser scene and library		1
lvclass	LabVIEW project		1
lvlib	LabVIEW project		1
lvproj	LabVIEW project		1
lwo2	LightWave Object	464f524d	1
lxo	Modo Scene		1
m2	World of Warcraft model	4d443230	1
max	3ds Max Scene		1
mb	Maya Binary		1
mc6	Poser scene and library		1
md2	Quake II Model	49445032	1
md3	Quake III Model	49445033	1
mdd	Point cache animation (MDD)		1
mdl	Source engine model	49445354	1
mechdb	Ansys Mechanical database		1
mi	mental ray scene		1
moho	Moho Anime Studio project		1
mph	COMSOL model		1
mphbin	COMSOL binary and text		1
mphtxt	COMSOL binary and text		1
mqx	Metasequoia extended model		1
mud	Mudbox		1
neu	Pro/E Neutral		1
nif	Gamebryo NIF	47616d656272796f2046696c	1
nwd	Navisworks Document		1
nwf	Navisworks File Set		1
oas	OASIS Layout	2553454d492d4f41534953	1
obz	Poser scene and library		1
op2	Nastran OP2 results		1
op4	Nastran output		1
otl	Houdini digital asset		1
par	Solid Edge Part		1
pc2	Point Cache 2	504f494e54434143484532	1
pcbdoc	Altium PCB Document		1
pcblib	Altium PCB Library		1
pcs	Pfaff PCS embroidery		1
pec	Brother PEC embroidery	2350454330303031	1
pes	Brother PES embroidery	23504553	1
pln	Archicad Project		1
plt	Tecplot binary data	2321544456	1
pmx	MikuMikuDance PMX model	504d5820	1
pp2	Poser scene and library		1
prc	PRC		1
prt	Creo/Pro-E Part		1
pz2	Poser scene and library		1
pz3	Poser scene and library		1
pzz	Poser scene and library		1
rcp	ReCap Project		1
rcs	ReCap Scan		1
rfa	Revit Family		1
rft	Revit Family Template		1
rte	Revit Template		1
rvt	Revit Project		1
s7p	Siemens Step 7 project		1
sab	ACIS SAB		1
sbs	Substance archive/graph		1
sbsar	Substance archive/graph		1
scdoc	Ansys Workbench project		1
sch	Eagle Schematic		1
schdoc	Altium Schematic Document		1
schlib	Altium Schematic Library		1
sew	Janome SEW embroidery		1
shv	Husqvarna SHV embroidery		1
sim	STAR-CCM+ simulation		1
skp	SketchUp Model	fffeff0e53006b0065007400	1
sl1	PrusaSlicer SL1 Archive		1
sl1s	PrusaSlicer SL1 Archive		1
sldasm	SolidWorks Assembly		1
sldd	Simulink dictionary and cache		1
slddrw	SolidWorks Drawing		1
sldprt	SolidWorks Part		1
slmx	Simulink dictionary and cache		1
slx	Simulink model		1
slxc	Simulink dictionary and cache		1
smc2	Omron Sysmac Studio project		1
spp	Substance Painter project		1
step.gz	Compressed STEP		1
stp.gz	Compressed STEP		1
stpz	Compressed STEP		1
stu	Schneider Unity Pro project		1
tcw	TurboCAD		1
ter	Terragen scene/terrain	544552524147454e54455252	1
tgd	Terragen scene/terrain	544552524147454e54455252	1
ufp	Ultimaker Format Package		1
usd	Universal Scene Description		1
usdc	USD Crate	5058522d55534443	1
vdb	OpenVDB volume	2042445600000000	1
vi	LabVIEW VI	525352430d0a00..4c56494e	1
vip	Pfaff VIP embroidery		1
vit	LabVIEW VI	525352430d0a00..4c56494e	1
vmd	MikuMikuDance motion	566f63616c6f6964204d6f74	1
vox	MagicaVoxel	564f5820	1
vp3	Husqvarna VP3 embroidery		1
vrmesh	V-Ray scene		1
vrscene	V-Ray scene		1
vvd	Source engine vertex data	49445356	1
vwx	Vectorworks		1
wbpj	Ansys Workbench project		1
wbpz	Ansys Workbench project		1
wings	Wings 3D		1
wrz	VRML (gzip)		1
x	DirectX Mesh	786f6620	1
x3db	X3D Binary		1
x3dbz	X3D compressed		1
x3dz	X3D compressed		1
x_b	Parasolid binary transmit		1
xas	Creo/Pro-E Assembly		1
xgen	XGen description		1
xmt_bin	Parasolid binary transmit		1
xpr	Creo/Pro-E Part		1
xxx	Singer embroidery		1
ycad	Ycad		1
zap15	Siemens TIA Portal V15 archive		1
zpr	ZBrush Tool		1
ztl	ZBrush Tool		1`],["Archives and disk images","#F3C969",`zip	ZIP archive	504b0304	3
7z	7-Zip archive	377abcaf271c	3
rar	RAR archive	526172211a0700	3
tar	TAR archive	257@7573746172	3
gz	Gzip	1f8b08	3
iso	ISO 9660 disc image	32769@4344303031	3
tar.gz	Gzip-compressed TAR		1
xz	XZ	fd377a585a00	3
bz2	Bzip2	425a68..314159265359	3
zst	Zstandard	28b52ffd	1
dmg	Apple disk image		1
wad	Doom WAD	49574144	1
cab	Microsoft Cabinet	4d534346	3
cb7	Comic book archive (7z)		3
cbr	Comic book archive (RAR)		3
cpio	CPIO archive	303730373031	3
lha	LHA/LZH archive	2@2d6c68..2d	3
lzh	LHA/LZH archive	2@2d6c68..2d	3
lzma	LZMA		3
tbz	Bzip2-compressed TAR		3
tbz2	Bzip2-compressed TAR		3
tgz	Gzip-compressed TAR		3
txz	XZ-compressed TAR		3
xar	XAR archive	78617221	3
bochsrc	Bochs configuration		2
ccd	CloneCD control file	5b436c6f6e6543445d	2
gdi	Dreamcast GD-ROM descriptor		2
hqx	BinHex 4.0	28546869732066696c65206d	2
ovf	Open Virtualization Format		2
shar	Shell archive		2
toc	CDRDAO table of contents		2
uu	UUencoded file		2
uue	UUencoded file		2
vbox	VirtualBox machine		2
vbox-prev	VirtualBox machine backup		2
vmc	Virtual PC configuration		2
vmsd	VMware snapshot metadata		2
vmtx	VMware template		2
vmx	VMware configuration		2
vmxf	VMware team configuration		2
001	Split archive part		1
2img	Apple II 2IMG disk image	32494d47	1
2mg	Apple II 2IMG disk image	32494d47	1
a2r	Applesauce flux image	41325232ff0a0d0a	1
ab	Android backup	414e44524f4944204241434b	1
ace	ACE archive	7@2a2a4143452a2a	1
adf	Amiga disk file		1
adz	Amiga compressed ADF		1
alz	ALZip archive	414c5a01	1
ar	Unix ar archive	213c617263683e0a	1
arc	ARC archive		1
arj	ARJ archive	60ea	1
atr	Atari 8-bit disk image		1
atx	Atari VAPI disk image	41543858	1
avhd	Hyper-V differencing disk		1
avhdx	Hyper-V differencing disk (VHDX)		1
ba2	Bethesda archive 2	42544458	1
backup	Backup file		1
bacpac	SQL Server BACPAC		1
bak	Backup file		1
big	EA BIG archive	42494746	1
bkf	Windows NT backup	54415045	1
bkp	Backup file		1
bny	Apple II ShrinkIt archive	4ef546e96ce5	1
bqy	Apple II ShrinkIt archive	4ef546e96ce5	1
bsa	Bethesda archive	42534100	1
bxy	Apple II ShrinkIt archive	4ef546e96ce5	1
bz	Bzip2	425a68..314159265359	1
bzip2	Bzip2	425a68..314159265359	1
cas	Atari/MSX cassette image	46554a49	1
cbt	Comic book archive (TAR)		1
cbz	Comic book archive (ZIP)		1
cdi	DiscJuggler CD image		1
chd	MAME Compressed Hunks of Data	4d436f6d70724844	1
ciso	Compressed ISO	4349534f	1
cpt	Compact Pro archive		1
cqm	CopyQM disk image		1
cramfs	CramFS image	453dcd28	1
cso	Compressed ISO	4349534f	1
d2m	CMD disk image		1
d4m	CMD disk image		1
d64	Commodore 64 disk image		1
d67	Commodore drive disk image		1
d71	Commodore 1571 disk image		1
d80	Commodore 8050 disk image		1
d81	Commodore 1581 disk image		1
d82	Commodore 8250 disk image		1
d88	PC-98 disk image		1
d90	Commodore drive disk image		1
d98	PC-98 disk image		1
daa	PowerISO image	4441410000000000	1
dax	Compressed PSP ISO	5a49534f	1
dfi	DiscFerret disk image	44464552	1
dhd	CMD disk image		1
dim	Atari ST disk image	52535900	1
dmk	TRS-80 DMK floppy image		1
dms	Amiga DMS disk archive	444d5321	1
dnp	CMD disk image		1
dsd	BBC Micro double-sided disk image		1
dsk	CPC/Spectrum DSK disk image	455854454e44454420435043	1
e01	EnCase evidence file	455646090d0aff00	1
ecm	ECM error-code-modeler	45434d00	1
erofs	EROFS image	1024@e2e1f5e0	1
esd	Windows Electronic Software Download		1
fdd	PC-98 disk image		1
fdi	Formatted Disk Image (FDI)	464449	1
g64	Commodore 1541 GCR disk image	4743522d31353431	1
gcf	Steam Game Cache File		1
gcm	GameCube disc image	28@c2339f3d	1
gcz	Dolphin GCZ disc image		1
gho	Norton Ghost image		1
gma	Garry's Mod addon	474d4144	1
grp	Build engine GRP	4b656e53696c7665726d616e	1
gtar	TAR archive	257@7573746172	1
gzip	Gzip	1f8b08	1
hdd	Parallels hard disk	576974686f75744672656553	1
hdi	PC-98 disk image		1
hdm	PC-98 disk image		1
hds	Parallels disk image		1
hfe	HxC floppy emulator image	4858435049434645	1
ima	Raw disk image		1
imd	ImageDisk floppy image	494d4420	1
img	Raw disk image		1
ipf	Amiga IPF disk image	43415053	1
isz	Zipped ISO	49735a21	1
itdb	iTunesDB	6d686264	1
ithmb	iPod thumbnails		1
itl	iTunes Library		1
itunesdb	iTunesDB	6d686264	1
jffs2	JFFS2 flash image		1
jso	Compressed PSP ISO	5a49534f	1
jv1	TRS-80 disk image		1
jv3	TRS-80 disk image		1
lrz	Lrzip	4c525a49	1
luks	LUKS encrypted volume	4c554b53babe	1
lz	Lzip	4c5a4950	1
lz4	LZ4	04224d18	1
lzo	LZO	894c5a4f000d0a1a0a	1
lzx	Amiga LZX archive		1
mbdb	iOS backup manifest	6d6264620500	1
mbdx	iOS backup index	6d6264780200	1
mdf	Alcohol disc image		1
mds	Alcohol media descriptor	4d4544494120444553435249	1
mfm	HxC MFM disk image	4858434d464d	1
mgt	DISCiPLE/+D disk image		1
mpq	Blizzard MPQ archive	4d50511a	1
msa	Atari ST MSA disk image		1
nbz	C64 disk image (X64/NBZ)	43154164	1
nfd	T98-Next NFD floppy image	543938464444494d4147452e	1
nhd	PC-98 disk image		1
nrg	Nero disc image		1
nvram	VM NVRAM		1
ort	Oric tape image		1
ova	Open Virtual Appliance		1
p64	C64 P64 flux disk image	5036342d31353431	1
pak	Quake PAK archive	5041434b	1
pck	Godot PCK package	47445043	1
pea	PeaZip PEA archive		1
pkg.tar.zst	Zstandard-compressed TAR		1
pvm	Parallels virtual machine		1
qcow	QEMU QCOW image	514649fb00000001	1
qcow2	QEMU QCOW2 image	514649fb00000002	1
qd	Famicom Disk System QD image		1
qed	QEMU Enhanced Disk	51454400	1
r00	RAR volume part		1
romfs	ROMFS image	2d726f6d3166732d	1
rpa	Ren'Py archive	5250412d	1
rvz	Dolphin RVZ disc image	52565a01	1
scl	TR-DOS SCL disk archive	53494e434c414952	1
sdk	Apple II ShrinkIt archive	4ef546e96ce5	1
sfs	SquashFS image	68737173	1
sfx	Self-extracting archive		1
shk	Apple II ShrinkIt archive	4ef546e96ce5	1
sit	StuffIt archive	53495421	1
sitx	StuffIt X archive	5374756666497421	1
snappy	Snappy framed	ff060000734e61507059	1
sparseimage	Apple sparse image		1
sqfs	SquashFS image	68737173	1
squashfs	SquashFS image	68737173	1
ssd	BBC Micro single-sided disk image		1
stx	Atari ST disk image	52535900	1
swm	Windows Imaging Format	4d5357494d000000	1
sz	Snappy framed	ff060000734e61507059	1
t64	C64 tape container (T64)	43363453207461706520696d	1
tar.bz2	Bzip2-compressed TAR		1
tar.lzma	LZMA-compressed TAR		1
tar.xz	XZ-compressed TAR		1
tar.z	Compress-compressed TAR		1
tar.zst	Zstandard-compressed TAR		1
taz	Compress-compressed TAR		1
tb2	Bzip2-compressed TAR		1
td0	Teledisk floppy image		1
tib	Acronis True Image backup		1
tibx	Acronis backup (new format)		1
tlz	LZMA-compressed TAR		1
trd	TR-DOS disk image		1
tzst	Zstandard-compressed TAR		1
tzx	ZX Spectrum tape image	5a5854617065211a	1
udi	Ultra Disk Image	55444921	1
uef	Acorn UEF tape image	5545462046696c6521	1
uif	MagicISO image		1
utm	UTM virtual machine		1
vbk	Veeam full backup		1
vdi	VirtualBox disk image	64@7f10dabe	1
vdk	Dragon/CoCo disk image		1
vfd	Virtual floppy disk		1
vhd	Virtual Hard Disk	636f6e6563746978	1
vhdx	Virtual Hard Disk v2	7668647866696c65	1
vib	Veeam incremental backup		1
vmcx	Hyper-V configuration		1
vmdk	VMware virtual disk	4b444d56	1
vmem	VMware memory		1
vmrs	Hyper-V runtime state		1
vmsn	VMware snapshot state		1
vmss	VMware suspended state		1
vpk	Valve package	3412aa55	1
vsf	VICE snapshot	5649434520536e617073686f	1
vsv	Hyper-V saved state		1
wbfs	Wii backup file system	57424653	1
wia	Wii disc archive (WIA)	57494101	1
wim	Windows Imaging Format	4d5357494d000000	1
woz	Apple II WOZ disk image	574f5a31ff0a0d0a	1
wud	Wii U disc image		1
wux	Wii U compressed disc image		1
wz	MapleStory WZ archive	504b4731	1
x64	C64 disk image (X64/NBZ)	43154164	1
xfd	Atari 8-bit raw disk image		1
xp3	KiriKiri XP3 archive	5850330d0a200a1a8b6701	1
xva	XenServer appliance		1
z	Unix compress	1f9d	1
z01	ZIP split part		1
zipx	WinZip extended ZIP		1
zoo	Zoo archive	20@dca7c4fd	1
zpaq	ZPAQ archive		1
zso	Compressed PSP ISO	5a49534f	1
zstd	Zstandard	28b52ffd	1`],["Code","#38B2AC",`kt	Kotlin source		4
py	Python		4
js	JavaScript		4
ts	TypeScript		4
html	HTML		4
css	CSS stylesheet		4
c	C source		4
rs	Rust		4
go	Go		4
java	Java source		4
swift	Swift		4
md	Markdown		4
xml	XML	3c3f786d6c	4
adoc	AsciiDoc		4
astro	Astro component		4
bash	Bash script		4
bat	Windows batch file		4
bib	BibTeX bibliography		4
cc	C++ source		4
cjs	CommonJS module		4
cmake	CMake module		4
cmd	Windows command script		4
cpp	C++ source		4
cs	C# source		4
dart	Dart		4
dockerfile	Dockerfile		4
fish	Fish script		4
frag	Fragment shader		4
glsl	OpenGL shader (GLSL)		4
gql	GraphQL		4
gradle	Gradle build script		4
graphql	GraphQL		4
groovy	Groovy source		4
h	C/C++ header		4
hlsl	HLSL shader		4
hpp	C++ header		4
htm	HTML		4
ipynb	Jupyter notebook		4
jsx	JSX		4
kts	Kotlin script		4
less	Less stylesheet		4
lock	Lock file		4
lua	Lua		4
m	Objective-C source		4
makefile	Makefile		4
markdown	Markdown		4
mjs	JavaScript module		4
mm	Objective-C++ source		4
mts	TypeScript ES module		4
org	Org mode		4
php	PHP		4
pl	Perl		4
ps1	PowerShell script		4
r	R		4
rb	Ruby		4
rst	reStructuredText		4
sass	Sass stylesheet		4
scala	Scala source		4
scss	SCSS stylesheet		4
sh	Shell script		4
svelte	Svelte component		4
tex	TeX / LaTeX source		4
tsx	TypeScript JSX		4
vb	Visual Basic source		4
vert	Vertex shader		4
vue	Vue single-file component		4
wgsl	WebGPU shader (WGSL)		4
xhtml	XHTML		4
zsh	Zsh script		4
4th	Forth		2
abap	ABAP		2
abnf	Backus-Naur Form		2
ada	Ada		2
adb	Ada		2
ads	Ada		2
agda	Agda		2
ahk	AutoHotkey script		2
ahkl	AutoHotkey script		2
am	Automake file		2
ant	Ant build file		2
apex	Salesforce Apex		2
apl	APL		2
aplc	APL		2
aplf	APL		2
apln	APL		2
appfile	Fastlane Fastfile		2
applescript	AppleScript source		2
arb	Application Resource Bundle		2
as	ActionScript		2
asciidoc	AsciiDoc		2
ascx	ASP.NET web form		2
asd	Common Lisp source		2
ashx	ASP.NET web form		2
asm	Assembly		2
asmx	ASP.NET web form		2
asp	Classic ASP		2
aspx	ASP.NET web form		2
atom	Atom feed		2
au3	AutoIt script		2
awk	AWK script		2
bas	BASIC		2
bashrc	Bash script		2
bazel	Bazel build file		2
berksfile	Berksfile		2
bf	Brainfuck		2
bi	BASIC		2
bibtex	BibTeX bibliography		2
blade.php	Laravel Blade template		2
bnd	Bnd build file		2
bnf	Backus-Naur Form		2
bqn	BQN		2
brewfile	Homebrew Brewfile		2
bst	BibTeX style		2
bsv	Bluespec SystemVerilog		2
buck	Buck build file		2
build	Bazel/Buck BUILD file		2
bzl	Bazel Starlark extension		2
c++	C++ source		2
cabal	Cabal package file		2
cairo	Cairo		2
capfile	Capistrano Capfile		2
carbon	Carbon		2
cartfile	Carthage Cartfile		2
cbl	COBOL		2
ceylon	Ceylon source		2
cfc	ColdFusion markup		2
cfm	ColdFusion markup		2
cfml	ColdFusion markup		2
cg	Cg shader		2
cgfx	Cg shader		2
cginc	Unity ShaderLab		2
ck	ChucK		2
cl	OpenCL kernel source		2
cl2	Common Lisp source		2
clar	Clarity		2
clj	Clojure source		2
cljc	Clojure common source		2
cljs	ClojureScript source		2
cls	LaTeX class		2
cmakelists	CMakeLists.txt		2
cob	COBOL		2
cobol	COBOL		2
coffee	CoffeeScript		2
comp	Compute shader		2
compute	Unity ShaderLab		2
cp	C++ source		2
cppm	C++ module interface		2
cpy	COBOL		2
cql	Cassandra Query Language		2
cr	Crystal		2
creole	Wiki markup		2
csd	Csound document		2
csh	C shell script		2
cshtml	Razor view		2
csproj	C# project		2
csx	C# script		2
cts	TypeScript CommonJS module		2
cu	CUDA source		2
cuh	CUDA header		2
cxx	C++ source		2
cypher	Cypher query		2
d	D		2
dfm	Lazarus form		2
dfy	Dafny		2
di	D		2
dm	BYOND DM source		2
dme	BYOND DM source		2
dot	Graphviz DOT		2
dpk	Delphi package		2
dpr	Pascal		2
dproj	Delphi package		2
dsp	Visual C++ 6 project		2
dtd	Document Type Definition		2
dts	Device tree source		2
dtsi	Device tree source		2
dtx	LaTeX documented source		2
dune	Dune build file		2
dyalog	APL		2
dzn	MiniZinc model		2
ebnf	Backus-Naur Form		2
ebuild	Gentoo ebuild		2
eclass	Gentoo ebuild		2
eex	Embedded Elixir		2
ejs	Embedded JavaScript template		2
el	Emacs Lisp		2
elm	Elm		2
ent	Document Type Definition		2
erb	Embedded Ruby		2
erl	Erlang		2
escript	Erlang script		2
ex	Elixir		2
exs	Elixir script		2
f	Fortran (fixed form)		2
f03	Fortran 90		2
f08	Fortran 90		2
f18	Fortran 90		2
f77	Fortran (fixed form)		2
f90	Fortran 90		2
f95	Fortran 90		2
fastfile	Fastlane Fastfile		2
fc	FunC		2
fmx	Lazarus form		2
fnl	Fennel		2
for	Fortran (fixed form)		2
fpp	Fortran preprocessed		2
fs	F# source		2
fsh	Fragment shader		2
fsi	F# signature		2
fsproj	F# project		2
fsscript	F# script		2
fst	F* source		2
fsti	F* source		2
fsx	F# script		2
fth	Forth		2
ftl	FreeMarker template		2
ftlh	FreeMarker template		2
ftn	Fortran (fixed form)		2
fun	Standard ML		2
fx	HLSL shader		2
fxh	HLSL shader		2
fxml	JavaFX FXML		2
g4	ANTLR 4 grammar		2
gdshader	Godot shader		2
gdshaderinc	Godot shader		2
gemfile	Gemfile		2
gemspec	Ruby		2
geom	Geometry shader		2
glade	Glade UI		2
gleam	Gleam		2
glslf	OpenGL shader (GLSL)		2
glslv	OpenGL shader (GLSL)		2
gms	GAMS model		2
gn	GN build file		2
gni	GN build file		2
gnumakefile	Makefile		2
gohtml	Go/text template		2
gotmpl	Go/text template		2
graphqls	GraphQL		2
gs	Google Apps Script		2
gsh	Groovy source		2
guardfile	Guardfile		2
gvy	Groovy source		2
gy	Groovy source		2
gyp	GYP build file		2
gypi	GYP build file		2
h++	C++ header		2
ha	Hare		2
haml	Haml template		2
handlebars	Handlebars template		2
hbs	Handlebars template		2
heex	Embedded Elixir		2
hh	C++ header		2
hlsli	HLSL shader		2
hql	Hive QL		2
hrl	Erlang header		2
hs	Haskell		2
hsc	Haskell with hsc2hs		2
hx	Haxe		2
hxml	Haxe		2
hxx	C++ header		2
hy	Hy		2
idl	Interface Definition Language		2
idr	Idris		2
ijs	J		2
ijt	J		2
in	Autoconf input		2
inl	C++ header		2
ino	Arduino sketch		2
io	Io		2
ipp	C++ source		2
ipy	IPython script		2
iss	Inno Setup script		2
itcl	Tcl		2
ixx	C++ module interface		2
j2	Jinja template		2
jade	Jade template		2
janet	Janet		2
jbuilder	Ruby		2
jcl	Job Control Language		2
jenkinsfile	Jenkinsfile		2
jinja	Jinja template		2
jinja2	Jinja template		2
jj	JavaCC grammar		2
jjt	JavaCC grammar		2
jl	Julia		2
jq	jq program		2
jrxml	JasperReports template		2
jsfl	Flash JavaScript		2
jsh	JShell script		2
jsp	JavaServer Pages		2
jspx	JavaServer Pages		2
justfile	Justfile		2
k	K / q		2
kql	Kusto Query Language		2
ksh	Korn shell script		2
l	Lex source		2
l5k	Rockwell Logix export		2
l5x	Rockwell Logix export		2
la	Libtool archive		2
latex	TeX / LaTeX source		2
ld	Linker script		2
lds	Linker script		2
lean	Lean		2
leex	Embedded Elixir		2
lex	Lex source		2
lfm	Lazarus form		2
lgt	Logtalk		2
lhs	Literate Haskell		2
liquid	Liquid template		2
lisp	Common Lisp source		2
litcoffee	CoffeeScript		2
livemd	Livebook notebook		2
ll	LLVM IR		2
lpi	Lazarus project		2
lpr	Pascal		2
lps	Lazarus project		2
ls	LiveScript		2
lsp	AutoLISP		2
ltx	TeX / LaTeX source		2
luau	Luau		2
m4	M4 macro file		2
mac	Maxima script		2
mak	Make include		2
make	Make include		2
mako	Mako template		2
man	Man page source		2
master	ASP.NET web form		2
maxhelp	Max patcher		2
maxpat	Max patcher		2
mcrl2	mCRL2 specification		2
mdown	Markdown		2
mdx	MDX		2
mediawiki	Wiki markup		2
mel	Maya Embedded Language		2
mermaid	Mermaid diagram		2
metal	Metal shader		2
mf	METAFONT / MetaPost		2
mk	Make include		2
mkd	Markdown		2
ml	OCaml		2
mli	OCaml interface		2
mll	OCaml lexer		2
mlw	Why3		2
mly	OCaml parser		2
mmd	Mermaid diagram		2
mojo	Mojo		2
moon	MoonScript		2
move	Move		2
mp	METAFONT / MetaPost		2
mps	MUMPS / M		2
ms	MAXScript		2
mumps	MUMPS / M		2
mustache	Mustache template		2
mxml	Flex MXML		2
mzn	MiniZinc model		2
nasm	NASM assembly		2
nb	Mathematica notebook		2
ncl	NCAR Command Language		2
nim	Nim		2
nimble	Nim		2
nims	Nim		2
ninja	Ninja build file		2
njk	Nunjucks template		2
nroff	Man page source		2
nsh	NSIS script		2
nsi	NSIS script		2
nu	Nushell script		2
nunjucks	Nunjucks template		2
nuspec	NuGet package spec		2
odin	Odin		2
opam	OPAM package		2
opml	OPML outline		2
p6	Raku		2
pas	Pascal		2
pbxproj	Xcode project		2
pcss	PostCSS stylesheet		2
pddl	Planning Domain Definition Language		2
pde	Arduino sketch		2
peg	PEG grammar		2
pegjs	PEG grammar		2
pgsql	PostgreSQL script		2
php3	PHP		2
php4	PHP		2
php5	PHP		2
php7	PHP		2
phps	PHP		2
phtml	PHP		2
pike	Pike		2
pipfile	Pipfile		2
pkb	PL/SQL		2
pkgbuild	Arch PKGBUILD		2
pks	PL/SQL		2
pl1	PL/I		2
plantuml	PlantUML		2
pli	PL/I		2
plsql	PL/SQL		2
pm	Perl		2
pml	Promela model		2
pmod	Pike		2
pod	Perl POD		2
podfile	CocoaPods Podfile		2
podspec	CocoaPods spec		2
pom	Maven POM		2
pony	Pony		2
postcss	PostCSS stylesheet		2
pot	Gettext template		2
pro	Prolog / Qt project		2
props	MSBuild properties		2
ps1xml	PowerShell XML format		2
psc	Papyrus source script		2
psgi	Perl		2
psm1	PowerShell module		2
psql	PostgreSQL script		2
pu	PlantUML		2
pug	Pug template		2
puml	PlantUML		2
purs	PureScript		2
pvs	PVS specification		2
pwn	Pawn source		2
pxd	Python		2
pxi	Python		2
pyi	Python		2
pyw	Python		2
pyx	Python		2
q	K / q		2
qasm	OpenQASM		2
qbs	Qbs project		2
qmd	Quarto document		2
qml	QML		2
qmlproject	QML		2
qmltypes	QML		2
qrc	Qt resource collection		2
qs	Q# source		2
rahit	Ray generation shader		2
rake	Ruby		2
rakefile	Rakefile		2
raku	Raku		2
rakudoc	Raku		2
rakumod	Raku		2
rakutest	Raku		2
razor	Razor view		2
rbi	Ruby		2
rbs	Ruby signature		2
rbw	Ruby		2
rc	Windows resource script		2
rc2	Windows resource script		2
rcall	Ray generation shader		2
rchit	Ray generation shader		2
rd	R		2
re	ReasonML		2
rei	ReasonML		2
res	ReScript		2
resi	ReScript		2
rest	reStructuredText		2
resw	Windows app resources		2
resx	NET resource XML		2
rex	REXX		2
rexx	REXX		2
rgen	Ray generation shader		2
rhtml	Embedded Ruby		2
rint	Ray generation shader		2
rkt	Racket		2
rktd	Racket		2
rktl	Racket		2
rmd	R Markdown		2
rmiss	Ray generation shader		2
rnc	RELAX NG schema		2
rng	RELAX NG schema		2
roc	Roc		2
rockspec	LuaRocks spec		2
roff	roff / troff		2
rq	SPARQL query		2
rss	RSS feed		2
ru	Ruby		2
s	Assembly (GNU)		2
sbt	sbt build definition		2
sc	Scala source		2
scd	SuperCollider code		2
sce	Scilab script		2
scm	Scheme		2
sco	Csound document		2
scons	SCons script		2
sconscript	SCons script		2
sconstruct	SCons script		2
scrbl	Racket		2
sdlxliff	SDL XLIFF		2
sed	sed script		2
sgm	SGML		2
sgml	SGML		2
shader	Unity ShaderLab		2
shtml	Server-parsed HTML		2
sky	Starlark		2
sld	Scheme		2
slim	Slim template		2
sln	Visual Studio solution		2
sma	Pawn source		2
smarty	Smarty template		2
sml	Standard ML		2
smt	SMT-LIB script		2
smt2	SMT-LIB script		2
snakefile	Snakemake file		2
sol	Solidity		2
sparql	SPARQL query		2
spvasm	SPIR-V assembly		2
srcinfo	Arch .SRCINFO		2
ss	Scheme		2
st	Smalltalk		2
star	Starlark		2
storyboard	Interface Builder storyboard		2
strings	Apple strings file		2
stringsdict	Apple plural strings		2
sty	LaTeX style		2
styl	Stylus stylesheet		2
stylus	Stylus stylesheet		2
surql	SurrealQL		2
sv	SystemVerilog		2
svh	SystemVerilog		2
t	Perl		2
tag	JSP tag file		2
tagx	JSP tag file		2
targets	MSBuild properties		2
tbx	TermBase eXchange		2
tcl	Tcl		2
tcsh	C shell script		2
tesc	Tessellation control shader		2
tese	Tessellation evaluation shader		2
texi	Texinfo		2
texinfo	Texinfo		2
textile	Textile		2
thor	Ruby		2
thy	Isabelle theory		2
tk	Tcl		2
tla	TLA+ specification		2
tmpl	Go/text template		2
tmx	Translation Memory eXchange		2
tpl	Template file		2
tpp	C++ source		2
tr	roff / troff		2
troff	roff / troff		2
tsp	TypeSpec		2
tt	Template Toolkit		2
tt2	Template Toolkit		2
tup	Tup build file		2
tupfile	Tup build file		2
twig	Twig template		2
txi	Texinfo		2
typ	Typst source		2
udo	Csound document		2
ui	Qt Designer UI		2
v	Verilog		2
vagrantfile	Vagrantfile		2
vala	Vala		2
vapi	Vala		2
vbe	Encoded VBScript		2
vbhtml	Razor view		2
vbproj	Visual Basic project		2
vbs	VBScript		2
vcxproj	Visual C++ project		2
vh	Verilog		2
vhdl	VHDL		2
vho	VHDL		2
vim	Vim script		2
vm	Velocity template		2
vsh	Vertex shader		2
vtl	Velocity template		2
vv	V language		2
vy	Vyper		2
wast	WebAssembly text		2
wat	WebAssembly text		2
why	Why3		2
wiki	Wiki markup		2
wixproj	WiX project		2
wl	Wolfram Language		2
workspace	Bazel WORKSPACE		2
wscript	Waf script		2
wsd	PlantUML		2
wsdl	WSDL service description		2
wsf	Windows Script File		2
wsgi	Python		2
wsh	Windows Script File		2
wxi	WiX source		2
wxl	WiX source		2
wxm	Maxima script		2
wxml	WeChat Mini Program markup		2
wxs	WiX source		2
wxss	WeChat Mini Program stylesheet		2
xaml	XAML		2
xcconfig	Xcode build configuration		2
xcstrings	Xcode string catalog		2
xht	XHTML		2
xib	Interface Builder storyboard		2
xlf	XLIFF translation		2
xliff	XLIFF localization		2
xq	XQuery		2
xql	XQuery		2
xqm	XQuery		2
xquery	XQuery		2
xqy	XQuery		2
xsd	XML Schema		2
xsl	XSL stylesheet		2
xslt	XSL stylesheet		2
xtend	Xtend source		2
y	Yacc/Bison grammar		2
yacc	Yacc/Bison grammar		2
yul	Yul		2
yy	Yacc/Bison grammar		2
zig	Zig		2
zprofile	Zsh script		2
zshenv	Zsh script		2
zshrc	Zsh script		2
axml	Android binary XML	03000800	1
mlx	MATLAB Live Script		1
qm	Qt compiled translation		1`],["Data and settings","#A685E8",`json	JSON		4
csv	Comma-separated values		4
sqlite	SQLite database	53514c69746520666f726d61	4
yaml	YAML		4
toml	TOML		4
ini	INI file		4
log	Log file		4
txt	Plain text		4
db	SQLite database	53514c69746520666f726d61	4
parquet	Apache Parquet	50415231	1
geojson	GeoJSON		4
mat	MATLAB MAT-file	4d41544c414220352e30204d	1
cfg	Configuration file		4
conf	Configuration file (conf)		4
db3	SQLite database	53514c69746520666f726d61	4
diff	Diff		4
env	Environment file		4
gitignore	Git ignore rules		4
jsonl	JSON Lines		4
ndjson	Newline-delimited JSON		4
nfo	NFO information file		4
patch	Patch		4
plist	Property list	62706c6973743030	4
properties	Java properties		4
proto	Protocol Buffers schema		4
reg	Windows registry script		4
s3db	SQLite database	53514c69746520666f726d61	4
sl3	SQLite database	53514c69746520666f726d61	4
sql	SQL script		4
sqlite3	SQLite database	53514c69746520666f726d61	4
tsv	Tab-separated values		4
webmanifest	Web app manifest		4
yml	YAML		4
adml	Group Policy language resource		2
admx	Group Policy template		2
arff	Weka ARFF		2
asn	ASN.1 module		2
asn1	ASN.1 module		2
authors	AUTHORS file		2
avdl	Avro schema		2
avsc	Avro schema		2
babelrc	ESLint configuration		2
bazelrc	Bazel rc file		2
bean	Beancount ledger		2
beancount	Beancount ledger		2
bicep	Azure Bicep		2
bicepparam	Azure Bicep		2
capnp	Cap'n Proto schema		2
changelog	Changelog		2
changes	Changelog		2
cnf	Configuration file (conf)		2
codeowners	CODEOWNERS		2
config	Configuration file (conf)		2
copying	License text		2
cron	crontab		2
crontab	crontab		2
cson	CoffeeScript Object Notation		2
ddl	SQL script		2
desktop	Desktop entry		2
dhall	Dhall		2
diz	NFO information file		2
edi	EDI interchange (X12)	4953412a	2
edn	Extensible Data Notation		2
eslintrc	ESLint configuration		2
fbs	FlatBuffers schema		2
fountain	Fountain screenplay		2
fstab	fstab		2
ged	GEDCOM family tree	302048454144	2
gedcom	GEDCOM family tree	302048454144	2
gexf	GEXF graph		2
gitconfig	Git configuration		2
gitmodules	Git configuration		2
graphml	GraphML		2
gv	Graphviz DOT		2
gvimrc	Vim configuration		2
har	HTTP Archive		2
hcl	HashiCorp Configuration Language		2
history	Changelog		2
hjson	Hjson		2
hledger	Ledger journal		2
hosts	hosts file		2
htaccess	Apache htaccess		2
htpasswd	Apache htpasswd		2
http	HTTP request file		2
iif	Intuit Interchange Format		2
inf	Setup information file		2
install	INSTALL file		2
ips	Apple crash report		2
json5	JSON5		2
jsonc	JSON with comments		2
jsonld	JSON-LD		2
jsonlines	JSON Lines		2
jsonnet	Jsonnet		2
kdl	KDL document		2
ldif	LDAP Data Interchange Format		2
ldjson	Newline-delimited JSON		2
ledger	Ledger journal		2
libsonnet	Jsonnet		2
licence	License text		2
license	License text		2
lp	Linear program (LP format)		2
mof	Managed Object Format		2
mount	systemd unit		2
mq4	MetaTrader 4 source		2
mq5	MetaTrader 5 source		2
mqh	MetaTrader include file		2
n3	Notation3		2
neon	NEON config		2
news	Changelog		2
nginx	nginx configuration		2
nix	Nix expression		2
nomad	Nomad job		2
notice	NOTICE file		2
npmignore	Git ignore rules		2
npmrc	npm configuration		2
nq	RDF N-Quads		2
nt	RDF N-Triples		2
ofx	Open Financial Exchange	4f4658484541444552	2
ovpn	OpenVPN configuration		2
owl	OWL ontology		2
path	systemd unit		2
pbtxt	Protocol Buffers text format		2
pkr.hcl	Packer template		2
pkrvars.hcl	Packer template		2
po	gettext translation catalog		2
pp	Puppet manifest		2
prettierrc	ESLint configuration		2
prisma	Prisma schema		2
procfile	Procfile		2
prototxt	Protocol Buffers text format		2
psd1	PowerShell data file		2
psv	Pipe-separated values		2
qbo	QuickBooks Web Connect		2
qfx	Quicken Financial Exchange		2
qif	Quicken Interchange Format		2
rdf	RDF/XML		2
rdl	SSRS report definition		2
rdlc	SSRS report definition		2
rdp	Remote Desktop connection		2
readme	README		2
rego	Rego policy		2
rej	Rejected patch hunks		2
ron	Rusty Object Notation		2
rptdesign	BIRT report design		2
rules	Rules file		2
service	systemd unit		2
sieve	Sieve mail filter		2
siv	Sieve mail filter		2
slice	systemd unit		2
sls	Salt state		2
smithy	Smithy model		2
socket	systemd unit		2
sudoers	sudoers		2
tab	Tab-separated values		2
target	systemd unit		2
text	Plain text		2
textproto	Protocol Buffers text format		2
tf	Terraform		2
tf.json	Terraform		2
tfstate	Terraform state		2
tfvars	Terraform variables		2
theme	Windows theme		2
thrift	Apache Thrift IDL		2
timer	systemd unit		2
todo	TODO file		2
trig	RDF TriG		2
ttl	RDF Turtle		2
unlicense	License text		2
vcl	Varnish configuration		2
vimrc	Vim configuration		2
wer	Windows Error Report		2
x12	EDI interchange (X12)	4953412a	2
xbrl	XBRL financial report		2
xmp	XMP sidecar metadata		2
yarnrc	npm configuration		2
accdb	Microsoft Access database (ACE)	00010000	1
accde	Microsoft Access database (ACE)	00010000	1
accdr	Microsoft Access database (ACE)	00010000	1
accdt	Microsoft Access database (ACE)	00010000	1
ade	Access workgroup / add-in database		1
arrow	Apache Arrow IPC file	4152524f5731	1
arrows	Apache Arrow IPC file	4152524f5731	1
arsc	Android compiled resources	02000c00	1
avro	Apache Avro container	4f626a01	1
bag	ROS bag	23524f534241472056	1
bdb	Berkeley DB		1
binpb	Protocol Buffers message		1
bson	BSON document		1
btr	Btrieve file		1
btv	Btrieve file		1
cbor	CBOR data		1
ckpt	PyTorch model file		1
db-journal	SQLite rollback journal		1
db-shm	SQLite shared-memory index		1
db-wal	SQLite write-ahead log	377f0682	1
dbc	FoxPro database container		1
dbf	dBase / xBase table		1
dbt	dBase memo file		1
debug	Detached debug info (ELF)		1
dit	Active Directory database		1
dsym	dSYM debug bundle		1
dta	Stata data file	3c73746174615f6474613e	1
duckdb	DuckDB database	8@4455434b	1
dwarf	DWARF debug info		1
dwo	DWARF split object		1
dwp	DWARF package		1
edb	Extensible Storage Engine database	4@efcdab89	1
etl	Event Trace Log		1
evt	Windows legacy event log	4@4c664c65	1
evtx	Windows XML event log	456c6646696c6500	1
ex4	MetaTrader 4 compiled program		1
ex5	MetaTrader 5 compiled program		1
fdb	Firebird database		1
feather	Feather table	46454131	1
fmp12	FileMaker Pro database		1
fp3	FileMaker Pro 3 database		1
fp5	FileMaker Pro database		1
fp7	FileMaker Pro database		1
fpt	FoxPro memo file		1
frm	MySQL table definition		1
ftm	Family Tree Maker file		1
ftw	Family Tree Maker file		1
gdb	Firebird database		1
gdbm	GNU dbm		1
gedx	GEDCOM X archive		1
gguf	GGUF model file	47475546	1
gmo	gettext compiled catalog	de120495	1
gnucash	GnuCash book		1
gramps	Gramps XML		1
hst	MetaTrader history		1
hyper	Tableau workbook and extract		1
ibd	InnoDB tablespace		1
ion	Amazon Ion binary	e00100ea	1
ipc	Apache Arrow IPC file	4152524f5731	1
jfr	Java Flight Recorder	464c5200	1
joblib	Python pickle		1
journal	systemd journal	4c504b5348485248	1
jsa	Java class data sharing archive		1
kch	Kyoto Cabinet hash database		1
kct	Kyoto Cabinet hash database		1
kmy	KMyMoney file		1
laccdb	Access lock file		1
ldb	LevelDB table		1
ldf	SQL Server database		1
leveldb	LevelDB table		1
lmdb	LMDB environment		1
mbf	Microsoft Money file		1
mcap	MCAP robotics log	894d434150300d0a	1
mda	Access workgroup / add-in database		1
mdb	Microsoft Access database (Jet)	00010000	1
mdbx	libmdbx database		1
mde	Access workgroup / add-in database		1
mdt	Access workgroup / add-in database		1
mdw	Access workgroup / add-in database		1
mny	Microsoft Money file		1
mo	gettext compiled catalog	de120495	1
msgpack	MessagePack data		1
myd	MySQL MyISAM data		1
myi	MySQL MyISAM index		1
nbt	Named Binary Tag		1
ndf	SQL Server database		1
ndx	dBase index		1
npy	NumPy array	934e554d5059	1
npz	NumPy array archive		1
ntar	Packet capture (pcapng)	0a0d0d0a	1
ntf	Lotus Notes database		1
ntx	dBase index		1
odb	OpenDocument database	504b0304	1
onnx	ONNX model		1
orc	Apache ORC		1
paf	Personal Ancestral File		1
pb	Protocol Buffers message		1
pbip	Power BI report		1
pbit	Power BI report		1
pbix	Power BI report		1
pcap	Packet capture (libpcap)	d4c3b2a1	1
pcapng	Packet capture (pcapng)	0a0d0d0a	1
pch	Precompiled header	43504348	1
pickle	Python pickle		1
pkl	Python pickle		1
pq	Apache Parquet	50415231	1
protobuf	Protocol Buffers message		1
pt	PyTorch model file		1
pth	PyTorch model file		1
px	Paradox index		1
qbb	QuickBooks company file		1
qbw	QuickBooks company file		1
qdf	Quicken data file		1
qvd	QlikView/Qlik Sense		1
qvf	QlikView/Qlik Sense		1
qvw	QlikView/Qlik Sense		1
rda	R workspace image	524458320a	1
rdata	R workspace image	524458320a	1
rdb	Redis RDB snapshot	52454449533030	1
rds	R serialized object		1
rdx	R lazy-load database index		1
realm	Realm database		1
rmtree	RootsMagic database		1
rpt	Crystal Reports		1
safetensors	Safetensors tensor file		1
sas7bdat	SAS data set	12@c2ea8160b31411cfbd920800	1
sav	SPSS data file	24464c32	1
ser	Java serialized object	aced0005	1
smile	Smile binary JSON		1
snoop	Solaris snoop capture	736e6f6f70000000	1
sqlite-shm	SQLite shared-memory index		1
sqlite-wal	SQLite write-ahead log	377f0682	1
sst	LevelDB / RocksDB sorted string table		1
tcb	Tokyo Cabinet database		1
tcf	Tokyo Cabinet database		1
tch	Tokyo Cabinet database		1
tde	Tableau workbook and extract		1
tfrecord	TensorFlow record file		1
tfrecords	TensorFlow record file		1
torrent	BitTorrent metainfo	64383a616e6e6f756e6365	1
tps	TopSpeed database		1
twb	Tableau workbook and extract		1
twbx	Tableau workbook and extract		1
ubj	Universal Binary JSON		1
wt	WiredTiger table		1
xg0	Paradox index		1
yg0	Paradox index		1
zrx	ZBrush related		1
zsav	SPSS data file	24464c32	1`],["Maps, science and medicine","#A9C04E",`gpx	GPS Exchange Format		4
kml	Keyhole Markup Language		4
shp	ESRI Shapefile	0000270a	1
fits	FITS image/table	53494d504c4520203d	1
dcm	DICOM	128@4449434d	1
nc	NetCDF classic file	43444601	1
h5	HDF5 file	894844460d0a1a0a	1
gpkg	GeoPackage	53514c69746520666f726d61	4
kmz	Zipped KML		4
mbtiles	MBTiles map tiles		4
vtk	VTK legacy data	232076746b20446174614669	4
vtp	VTK polydata		4
xyz	XYZ coordinates		4
ado	Stata ado program		2
aln	Clustal alignment	434c555354414c	2
bed	BED genomic intervals		2
bedgraph	Wiggle track		2
broadpeak	ENCODE peaks		2
bug	BUGS model		2
case	EnSight case		2
cdl	NetCDF CDL text		2
cdxml	ChemDraw XML		2
cif	Crystallographic Information File		2
cml	Chemical Markup Language		2
cpg	Shapefile code page		2
cub	Gaussian cube		2
cube	Gaussian cube		2
do	Stata do-file		2
dx	JCAMP-DX spectrum	23235449544c453d	2
embl	EMBL flat file		2
encas	EnSight case		2
ers	ER Mapper raster header	446174617365744865616465	2
fa	FASTA sequences		2
faa	FASTA sequences		2
fai	FASTA index		2
fas	FASTA sequences		2
fasta	FASTA sequences		2
fastq	FASTQ reads		2
fchk	Gaussian formatted checkpoint		2
ffn	FASTA sequences		2
fna	FASTA sequences		2
fq	FASTQ reads		2
frn	FASTA sequences		2
gbff	GenBank flat file	4c4f435553	2
gbk	GenBank flat file	4c4f435553	2
gct	GSEA data		2
genbank	GenBank flat file	4c4f435553	2
gff	General Feature Format	23236766662d76657273696f	2
gff3	General Feature Format	23236766662d76657273696f	2
gii	GIFTI surface data		2
gjf	Gaussian input		2
gmt	GSEA data		2
gmx	GSEA data		2
gro	GROMACS structure		2
gtf	Gene Transfer Format		2
hea	PhysioNet WFDB header		2
hl7	HL7 v2 message	4d53487c5e7e5c26	2
hmm	HMMER profile	484d4d4552332f	2
hv	Interfile header	21494e54455246494c45	2
ifh	Interfile header	21494e54455246494c45	2
itp	GROMACS topology		2
jcm	JCAMP-DX spectrum	23235449544c453d	2
jdx	JCAMP-DX spectrum	23235449544c453d	2
jgw	World file		2
jsl	JMP script		2
las	LAS well log		2
maf	Multiple alignment format	23236d61662076657273696f	2
mgf	Mascot Generic Format		2
mmcif	Crystallographic Information File		2
mol	MDL Molfile		2
mol2	Tripos Mol2		2
molden	Molden file	5b4d6f6c64656e20466f726d	2
mop	MOPAC		2
mopin	MOPAC		2
mrv	Marvin document		2
ms1	MS1 MS2 spectra		2
ms2	MS1 MS2 spectra		2
mtx	Matrix Market	25254d61747269784d61726b	2
mzdata	mzData		2
mzid	mzIdentML		2
mzml	mzML mass spectrometry		2
mzxml	mzXML mass spectrometry		2
narrowpeak	ENCODE peaks		2
newick	Newick tree		2
nex	NEXUS phylogenetics	234e45585553	2
nexus	NEXUS phylogenetics	234e45585553	2
nlogo	NetLogo model		2
nlogox	NetLogo model		2
nwk	Newick tree		2
oebin	Open Ephys structure file		2
osm	OpenStreetMap XML		2
ows	Orange workflow		2
parm7	AMBER topology	2556455253494f4e	2
pdbqt	AutoDock PDBQT		2
pgw	World file		2
phy	PHYLIP alignment		2
phylip	PHYLIP alignment		2
pqr	PQR charged PDB		2
prj	Projection definition (WKT)		2
prmtop	AMBER topology	2556455253494f4e	2
pvd	ParaView data collection		2
pvsm	ParaView state		2
pvtu	VTK parallel unstructured grid		2
pzfx	GraphPad Prism		2
qgs	QGIS project		2
qual	FASTA quality scores		2
rmp	RapidMiner process		2
rproj	RStudio project		2
rxn	MDL reaction file	2452584e	2
sas	SAS program		2
sci	Scilab script		2
sd	Structure-Data File		2
smiles	SMILES		2
sps	SPSS syntax		2
stan	Stan model		2
stk	Stockholm alignment	232053544f434b484f4c4d	2
sto	Stockholm alignment	232053544f434b484f4c4d	2
tcx	Garmin Training Center XML		2
tfw	World file		2
tle	Two-line element set		2
top	GROMACS topology		2
topojson	TopoJSON		2
tre	Newick tree		2
vhdr	BrainVision header		2
vmrk	BrainVision markers		2
vot	VOTable		2
votable	VOTable		2
vrt	GDAL virtual raster		2
vts	VTK structured grid		2
wfn	Wavefunction file		2
wfx	Wavefunction file		2
wig	Wiggle track		2
wkt	Well-Known Text geometry		2
wld	World file		2
wsp	FlowJo workspace		2
2bit	UCSC 2bit genome	4327411a	1
ab1	ABIF sequencer trace	41424946	1
abf	Axon Binary Format	41424632	1
abi	ABIF sequencer trace	41424946	1
acs	Cytobank archive		1
aprx	ArcGIS Pro project		1
ar2v	NEXRAD Level II radar	41523256	1
asdf	Advanced Scientific Data Format	2341534446	1
baf	Bruker mass spectrometry		1
bai	BAM index	42414901	1
bam	BAM alignments		1
bb	bigBed track	ebf28987	1
bcf	Binary VCF		1
bcl	Illumina base calls		1
bgz	Block gzip (BGZF)		1
bif	Ventana whole-slide image		1
bigbed	bigBed track	ebf28987	1
bigwig	bigWig track	26fc8f88	1
bil	Band-interleaved raster		1
bip	Band-interleaved raster		1
blow5	Nanopore signal	8b504f440d0a1a0a	1
brix	Electron density map		1
bsq	Band-interleaved raster		1
bufr	BUFR	42554652	1
bw	bigWig track	26fc8f88	1
cbcl	Illumina base calls		1
ccp4	MRC cryo-EM map	208@4d415020	1
cdf	NASA Common Data Format	cdf30001	1
cdx	ChemDraw drawing	566a434430313030	1
clocs	Illumina base calls		1
cnt	Neuroscan continuous EEG		1
cram	CRAM alignments	4352414d	1
crd	AMBER coordinates		1
csi	Coordinate-sorted index		1
cxd	Hamamatsu CXD		1
czi	Zeiss CZI microscopy	5a495352415746494c45	1
dcd	CHARMM/NAMD DCD trajectory	4@434f5244	1
dct	Stata auxiliary files		1
dem	USGS Digital Elevation Model		1
dic	DICOM	128@4449434d	1
dicom	DICOM	128@4449434d	1
dicomdir	DICOMDIR		1
dlis	DLIS well log		1
dm3	Gatan DigitalMicrograph		1
dm4	Gatan DigitalMicrograph		1
dna	SnapGene sequence	5@536e617047656e65	1
dsn6	Electron density map		1
dt0	DTED elevation	55484c31	1
dt1	DTED elevation	55484c31	1
dt2	DTED elevation	55484c31	1
e00	ArcInfo Export (E00)		1
edf	European Data Format	3020202020202020	1
edr	GROMACS run, energy, plot		1
eeg	EEG recording		1
egp	SAS Enterprise Guide		1
emi	FEI TIA emission		1
fast5	Nanopore FAST5		1
fcs	Flow Cytometry Standard	464353322e30	1
featurexml	Proteomics XML family		1
fgb	FlatGeobuf	666762..66676200	1
fid	NMR free induction decay		1
fif	Neuromag FIF		1
fit	Garmin FIT activity	8@2e464954	1
flt	Band-interleaved raster		1
foam	OpenFOAM case		1
fsa	ABIF sequencer trace	41424946	1
fts	FITS image/table	53494d504c4520203d	1
fz	FITS image/table	53494d504c4520203d	1
gcd	Shimadzu LabSolutions		1
gcproj	Gene Codes project		1
gdf	General Data Format for biosignals	47444620	1
gdt	gretl data		1
geneious	Geneious		1
geotiff	GeoTIFF		1
gipl	GIPL volume		1
gph	Stata graph		1
gpj	Golden Software Grapher		1
grb	GRIB edition 1	47524942......01	1
grb2	GRIB edition 2	47524942......02	1
grd	Surfer grid	44534141	1
grf	Golden Software Grapher		1
grib	GRIB edition 1	47524942......01	1
grib1	GRIB edition 1	47524942......01	1
grib2	GRIB edition 2	47524942......02	1
gtif	GeoTIFF		1
h5ad	AnnData HDF5		1
h5seurat	Seurat HDF5		1
hdf	HDF4 file	0e031301	1
hdf4	HDF4 file	0e031301	1
hdf5	HDF5 file	894844460d0a1a0a	1
he5	HDF5 file	894844460d0a1a0a	1
hgt	SRTM elevation tile		1
ibw	Igor Pro binary wave		1
idxml	Proteomics XML family		1
ims	Imaris		1
inpcrd	AMBER coordinates		1
itx	Igor Pro experiment		1
jasp	JASP analysis		1
jmp	JMP data		1
jnb	SigmaPlot		1
jrn	JMP journal		1
knar	KNIME workflow		1
knwf	KNIME workflow		1
lay	Tecplot layout and data	2321544456	1
laz	Compressed LAS point cloud		1
lcd	Shimadzu LabSolutions		1
lif	Leica microscopy		1
lmd	Flow cytometry list mode		1
locs	Illumina base calls		1
lof	Leica microscopy		1
loom	Loom single-cell matrix		1
lpk	ESRI layer package		1
lpkx	ESRI layer package		1
lsm	Zeiss LSM image		1
lyr	ESRI layer file		1
mata	Stata auxiliary files		1
mcdx	Mathcad worksheet		1
mdcrd	AMBER coordinates		1
mff	EGI MFF		1
mgh	FreeSurfer MGH volume		1
mgx	Minitab graph		1
mgz	FreeSurfer MGZ volume (gzipped MGH)		1
mha	MetaImage		1
mhd	MetaImage		1
minc	MINC volume		1
miniseed	miniSEED seismology		1
mla	Maple worksheet		1
mlapp	MATLAB app, project, toolbox		1
mlproj	MATLAB app, project, toolbox		1
mltbx	MATLAB app, project, toolbox		1
mmtf	MMTF structure		1
mnc	MINC volume		1
mpj	Minitab project		1
mpk	ArcGIS map package		1
mrc	MRC cryo-EM map	208@4d415020	1
mrcs	MRC image stack	208@4d415020	1
mrxs	3DHistech MIRAX slide		1
mseed	miniSEED seismology		1
mtw	Minitab worksheet		1
mtz	CCP4 MTZ reflections	4d545a20	1
mws	Maple worksheet		1
mxd	ArcMap map document		1
mzq	Proteomics XML family		1
mztab	Proteomics XML family		1
nbp	Wolfram script and WXF		1
nc4	HDF5 file	894844460d0a1a0a	1
nd2	Nikon NIS-Elements ND2	dacebe0a	1
ndpi	Hamamatsu NDPI slide		1
netcdf	NetCDF classic file	43444601	1
nev	Blackrock neural data	4e455552414c4556	1
nhdr	NRRD volume	4e525244303030	1
nii	NIfTI neuroimaging	344@6e2b3100	1
nii.gz	NIfTI neuroimaging	344@6e2b3100	1
nirs	Shared Near Infrared Spectroscopy Format		1
nitf	NITF imagery	4e495446	1
nrrd	NRRD volume	4e525244303030	1
ns1	Blackrock neural data	4e455552414c4556	1
ns2	Blackrock neural data	4e455552414c4556	1
ns3	Blackrock neural data	4e455552414c4556	1
ns4	Blackrock neural data	4e455552414c4556	1
ns5	Blackrock neural data	4e455552414c4556	1
ns6	Blackrock neural data	4e455552414c4556	1
nwb	Neurodata Without Borders		1
ogw	OriginLab project	43505941	1
oib	Olympus FluoView		1
oif	Olympus FluoView		1
omap	Electron density map		1
ome.tif	OME-TIFF		1
ome.tiff	OME-TIFF		1
omv	jamovi		1
opj	OriginLab project	43505941	1
opju	OriginLab project	43505941	1
opx	OriginLab project	43505941	1
osm.pbf	OpenStreetMap PBF		1
otpu	OriginLab project	43505941	1
pbf	OpenStreetMap PBF		1
pepxml	Proteomics XML family		1
pl2	Plexon data	504c4558	1
plx	Plexon data	504c4558	1
pmtiles	PMTiles map tile archive	504d54696c6573	1
pod5	Nanopore signal	8b504f440d0a1a0a	1
por	SPSS portable		1
ppkx	ArcGIS Pro project package		1
prism	GraphPad Prism		1
protxml	Proteomics XML family		1
pvti	VTK XML data		1
pvtp	VTK XML data		1
pvtr	VTK XML data		1
pvts	VTK XML data		1
pxp	Igor Pro experiment		1
pxt	Igor Pro experiment		1
pzf	GraphPad Prism		1
pzm	GraphPad Prism		1
qgd	Shimadzu LabSolutions		1
qgz	QGIS zipped project		1
qix	MapServer quadtree spatial index		1
rhd	Intan data	022791c6	1
rhs	Intan data	022791c6	1
root	CERN ROOT file	726f6f74	1
rst7	AMBER coordinates		1
sac	SAC seismogram		1
sas7bcat	SAS format catalog		1
sas7bitm	SAS Enterprise Guide		1
sas7bndx	SAS index		1
sas7bpgm	SAS Enterprise Guide		1
sas7butl	SAS Enterprise Guide		1
sas7bvew	SAS view		1
sbn	ESRI spatial index		1
sbx	ESRI spatial index		1
scn	Leica SCN slide		1
scp	SCP-ECG		1
sdt	Becker-Hickl SPC data		1
segy	SEG-Y seismic		1
set	EEGLAB dataset		1
sff	Standard Flowgram Format	2e736666	1
sgp	SigmaPlot		1
sgy	SEG-Y seismic		1
shx	Shapefile index	0000270a	1
slow5	Nanopore signal	8b504f440d0a1a0a	1
smcl	Stata auxiliary files		1
smr	Spike2 data		1
smrx	Spike2 data		1
snirf	Shared Near Infrared Spectroscopy Format		1
spa	Thermo OMNIC spectrum		1
spe	Princeton Instruments SPE		1
spg	Thermo OMNIC spectrum		1
spj	SPSS viewer output		1
spo	SPSS viewer output		1
spw	SigmaPlot		1
sra	NCBI SRA archive	4e4342492e737261	1
srs	Thermo OMNIC spectrum		1
sta	Statistica dataset		1
stpr	Stata auxiliary files		1
stsem	Stata auxiliary files		1
svs	Aperio whole-slide image		1
syz	Systat graph		1
szplt	Tecplot layout and data	2321544456	1
tbi	Tabix index		1
tdf	Bruker mass spectrometry		1
tdf_bin	Bruker mass spectrometry		1
tdms	NI TDMS	5444536d	1
tpk	ArcGIS tile package		1
tpkx	ArcGIS tile package (compact)		1
tpr	GROMACS run, energy, plot		1
traml	Proteomics XML family		1
trk	TrackVis tractography	545241434b	1
trr	GROMACS TRR trajectory	000007c9	1
vff	VFF volume	6e636161	1
vsi	Olympus VSI		1
vtkhdf	VTK XML data		1
vtr	VTK XML data		1
wf1	EViews workfile		1
wf2	EViews workfile		1
wiff	SCIEX mass spectrometry data		1
wkb	Well-Known Binary geometry		1
wls	Wolfram script and WXF		1
wxf	Wolfram script and WXF		1
xdf	Extensible Data Format	5844463a	1
xisf	PixInsight XISF	5849534630313030	1
xlef	Leica microscopy		1
xmcd	Mathcad worksheet		1
xmcdz	Mathcad worksheet		1
xpt	SAS transport	484541444552205245434f52	1
xtc	GROMACS XTC trajectory	000007cb	1
xvg	GROMACS run, energy, plot		1
yep	Bruker mass spectrometry		1
zarr	Zarr array store		1
zvi	Zeiss ZVI		1`],["Apps and programs","#E8963C",`apk	Android package		3
exe	Windows executable (PE)	4d5a	1
jar	Java archive		3
elf	ELF executable	7f454c46	1
so	Shared object (ELF)		1
deb	Debian package	213c617263683e0a	3
msi	Windows Installer		1
wasm	WebAssembly module	0061736d01000000	1
dex	Dalvik executable	6465780a......00	1
aab	Android App Bundle		3
apks	Android split APK set		3
crx	Chrome extension	43723234	3
pkg	macOS installer package		3
rpm	RPM package	edabeedb	3
xpi	Firefox extension		3
hex	Intel HEX		2
ihex	Intel HEX		2
ihx	Intel HEX		2
mot	Motorola S-record		2
s19	Motorola S-record		2
s28	Motorola S-record		2
s37	Motorola S-record		2
srec	Motorola S-record		2
tbd	Text-based stub library	2d2d2d202174617069	2
xdc	Xilinx design constraints		2
3dsx	Nintendo 3DS homebrew	33445358	1
a	Static library (ar archive)		1
aar	Android library archive		1
acm	Audio compression manager codec		1
aout	a.out executable		1
apkm	Android split APK set		1
appimage	AppImage	7f454c46........414902	1
appx	AppX package		1
appxbundle	AppX bundle		1
art	Android runtime image	6172740a	1
ax	DirectShow filter		1
axf	ELF executable	7f454c46	1
bc	LLVM bitcode	4243c0de	1
beam	Erlang BEAM	464f5231........4245414d	1
bin	Raw binary image		1
bit	Xilinx FPGA bitstream		1
bootimg	Android boot image	414e44524f494421	1
bpl	Delphi package library		1
bundle	Mach-O bundle		1
bzimage	Linux kernel (bzImage)	514@48647253	1
cap	UEFI capsule	edd5cb6d2de8444cbda17194	1
cdex	Compact Dalvik executable	63646578	1
cia	Nintendo 3DS CIA		1
class	Java class file	cafebabe	1
com	DOS COM program		1
conda	Conda package		1
cpl	Control Panel item		1
crate	Rust crate		1
cubin	CUDA binary		1
dacpac	SQL Server data-tier package		1
dfu	DfuSe firmware	4466755365	1
dll	Dynamic-link library		1
dol	GameCube / Wii executable (DOL)		1
dtb	Device tree blob	d00dfeed	1
dtbo	Device tree overlay		1
dxbc	DirectX shader bytecode	44584243	1
dxil	DXIL shader		1
dylib	macOS dynamic library		1
ear	Enterprise application archive		1
efi	UEFI application		1
egg	Python egg		1
elc	Emacs Lisp bytecode	3b454c43	1
fasl	Common Lisp compiled		1
fatbin	CUDA fat binary	50ed55ba	1
fd	UEFI flash device image		1
flatpak	Flatpak bundle		1
fv	UEFI firmware volume	40@5f465648	1
gdc	Godot compiled script	47445343	1
gem	RubyGem		1
hbc	Hermes bytecode		1
ime	Input method editor		1
initramfs	Initial ramdisk		1
initrd	Initial ramdisk		1
ipa	iOS app archive		1
ipsw	iOS firmware		1
itb	Flattened image tree (FIT)		1
jimage	Java runtime image		1
jmod	Java module (JMOD)	4a4d0100	1
jnilib	Java native library (macOS)		1
ko	Linux kernel module		1
lib	Static or import library		1
luac	Lua bytecode	1b4c7561	1
lub	Lua bytecode	1b4c7561	1
macho	Mach-O binary	feedface	1
metallib	Metal shader library	4d544c42	1
mexa64	MATLAB MEX (Linux 64-bit)		1
mexmaca64	MATLAB MEX (macOS ARM)		1
mexw32	MATLAB MEX (Windows 32-bit)		1
mexw64	MATLAB MEX (Windows 64-bit)		1
mpkg	macOS installer package		1
mrb	mruby bytecode	52495445	1
msix	MSIX package		1
msixbundle	MSIX bundle		1
msm	Windows Installer merge module		1
msp	Windows Installer patch		1
msstyles	Windows visual style		1
mst	Windows Installer transform		1
msu	Windows Update package		1
mui	Multilingual UI resource		1
nca	Nintendo Content Archive		1
netmodule	.NET module		1
nro	Nintendo Switch NRO	16@4e524f30	1
nso	Nintendo Switch NSO	4e534f30	1
nsp	Nintendo Switch Submission Package	50465330	1
nupkg	NuGet package		1
o	Object file		1
oat	Android OAT file	6f61740a	1
ocx	ActiveX control		1
odex	Optimized Dalvik executable	6465790a......00	1
out	a.out executable		1
pbp	PlayStation Portable EBOOT	00504250	1
pex	Papyrus compiled script		1
pof	Intel FPGA programmer object file		1
psx	PlayStation executable (PS-X EXE)	50532d5820455845	1
pup	PS3 update package	5343455546000000	1
pyc	Python bytecode		1
pyd	Python extension module (Windows)		1
pyo	Optimised Python bytecode		1
pyz	Python zipapp		1
pyzw	Python zipapp		1
rbc	Rubinius bytecode		1
rbf	Intel FPGA raw binary file		1
rlib	Rust library		1
rpyc	Ren'Py compiled script	52454e50592052504332	1
scpt	Compiled AppleScript	46617364554153	1
scr	Screensaver		1
self	PlayStation SELF executable	53434500	1
snap	Snap package		1
snupkg	NuGet symbol package		1
sof	Intel FPGA SRAM object file		1
spv	SPIR-V shader	03022307	1
swf	Flash movie	465753	1
trx	TRX firmware	48445230	1
ubi	UBI image	55424923	1
udeb	Debian package	213c617263683e0a	1
uf2	UF2 firmware	5546320a57515d9e	1
uimage	U-Boot legacy image	27051956	1
vdex	Verified Dalvik executable	76646578	1
vmlinux	Linux kernel (ELF)		1
vmlinuz	Linux kernel (bzImage)	514@48647253	1
vsix	Visual Studio extension		1
vst3	VST3 plug-in		1
war	Web application archive		1
whl	Python wheel		1
winmd	Windows metadata		1
xap	Silverlight application package		1
xapk	XAPK bundle		1
xbe	Xbox executable	58424548	1
xex	Xbox 360 executable	58455832	1
xll	Excel add-in (DLL)		1
zimage	Linux kernel (ARM zImage)	36@18286f01	1`],["Fonts","#F8EFE2",`ttf	TrueType font	00010000	4
otf	OpenType font	4f54544f	4
woff2	Web Open Font Format 2	774f4632	4
woff	Web Open Font Format	774f4646	4
afm	Adobe Font Metrics	5374617274466f6e744d6574	2
bdf	Bitmap Distribution Format font	5354415254464f4e5420	2
glyphs	Glyphs font source		2
pfa	PostScript Type 1 ASCII font	252150532d41646f6265466f	2
sfd	FontForge spline font database	53706c696e65466f6e744442	2
ttx	TTX font dump		2
cff	Compact Font Format		1
dfont	Mac data-fork font suitcase		1
eot	Embedded OpenType		1
fnt	Windows bitmap font		1
fon	Windows bitmap font library		1
otb	OpenType bitmap font		1
otc	Font collection	74746366	1
pcf	Portable Compiled Format font	01666370	1
pfb	PostScript Type 1 binary font	8001	1
psf	PC Screen Font	72b54a86	1
psfu	PC Screen Font	72b54a86	1
snf	X11 Server Normal Format font		1
ttc	Font collection	74746366	1`],["Mail, calendars and keys","#7CC4F0",`eml	Email message (RFC 822)		4
ics	iCalendar	424547494e3a5643414c454e	4
vcf	vCard	424547494e3a5643415244	4
pem	PEM (Base64 armored)	2d2d2d2d2d424547494e20	2
p12	PKCS#12 keystore		1
1pif	1Password interchange		2
appref-ms	ClickOnce application reference		2
contact	Windows Contact		2
csr	Certificate signing request	2d2d2d2d2d424547494e2043	2
emlx	Apple Mail message		2
fileloc	macOS file location		2
group	Windows Contact group		2
ical	iCalendar	424547494e3a5643414c454e	2
icalendar	iCalendar	424547494e3a5643414c454e	2
ifb	iCalendar free/busy		2
inetloc	macOS Internet location		2
jwk	JSON Web Key		2
keyx	KeePass XML key file		2
library-ms	Windows library		2
mab	Mork address book	2f2f203c212d2d203c6d6462	2
mbox	Mbox mailbox		2
mht	MHTML web archive		2
mhtml	MHTML web archive		2
msc	Management Console snap-in		2
msf	Thunderbird mail summary		2
nws	Windows Live Mail news message		2
ppk	PuTTY private key	50755454592d557365722d4b	2
scf	Explorer command file		2
search-ms	Windows saved search		2
spkac	SPKAC certificate request		2
trashinfo	Trash info	5b547261736820496e666f5d	2
url	Internet shortcut	5b496e7465726e657453686f	2
vcard	vCard	424547494e3a5643415244	2
vcs	vCalendar		2
vmg	vMessage	424547494e3a564d5347	2
webloc	macOS web location		2
website	Internet shortcut	5b496e7465726e657453686f	2
abbu	macOS Address Book archive		1
aes	AES Crypt file	4145530200	1
age	age encrypted file	6167652d656e637279707469	1
alias	macOS alias		1
bks	BouncyCastle KeyStore		1
blf	Common Log File System base log		1
bom	Bill of Materials	424f4d53746f7265	1
car	Compiled asset catalog		1
cat	Security catalog		1
cer	Certificate (CER)		1
core	Core dump (ELF)	7f454c46................	1
crdownload	Chrome partial download		1
crl	Certificate revocation list	2d2d2d2d2d424547494e2058	1
crt	Certificate (CRT)		1
dbx	Outlook Express mailbox	cfad12fe..fd746f	1
der	DER-encoded ASN.1		1
dmp	Windows kernel dump	5041474544554d50	1
drv	Device driver		1
ds_store	macOS .DS_Store	0000000142756431	1
dsstore	macOS .DS_Store	0000000142756431	1
ehthumbs.db	Windows Thumbs.db		1
emlxpart	Apple Mail partial message part		1
gpg	GnuPG binary data		1
hc	VeraCrypt volume		1
hdmp	Windows minidump	4d444d50	1
hiv	Windows Registry hive	72656766	1
hprof	Java heap dump	4a4156412050524f46494c45	1
icloud	iCloud placeholder		1
jceks	Java Cryptography Extension KeyStore	cececece	1
jks	Java KeyStore	feedfeed	1
job	Task Scheduler job		1
kbx	GnuPG keybox	8@4b425866	1
kdb	KeePass 1 database	03d9a29a65fb4bb5	1
kdbx	KeePass 2 database	03d9a29a67fb4bb5	1
kdmp	Windows kernel dump	5041474544554d50	1
kext	macOS kernel extension		1
keychain	macOS keychain	6b796368	1
keychain-db	macOS keychain	6b796368	1
keystore	Java KeyStore	feedfeed	1
lnk	Windows shortcut	4c0000000114020000000000	1
localized	macOS localized marker		1
log1	Registry hive transaction log		1
log2	Registry hive transaction log (secondary)		1
lproj	macOS localization folder		1
mbx	Eudora/Pegasus mailbox		1
mdmp	Windows minidump	4d444d50	1
msg	Outlook message		1
nib	Interface Builder NIB		1
nk2	Outlook nickname cache		1
nls	National Language Support table		1
oab	Outlook offline address book		1
oft	Outlook template		1
olm	Outlook for Mac archive		1
opvault	1Password OPVault		1
ost	Outlook offline folders		1
p10	PKCS#10 request		1
p7b	PKCS#7 certificate bundle	2d2d2d2d2d424547494e2050	1
p7c	PKCS#7 certs-only message		1
p7m	PKCS#7 enveloped message		1
p7r	PKCS#7 certification response		1
p7s	PKCS#7 signature		1
p8	PKCS#8 private key		1
pab	Outlook personal address book		1
pf	Windows Prefetch	4@53434341	1
pfx	PKCS#12 keystore		1
pgp	PGP data		1
pif	Program information file		1
pk8	Android/DER private key		1
pol	Group Policy registry.pol	5052656701000000	1
prefetch	Windows Prefetch	4@53434341	1
psafe3	Password Safe v3	50575333	1
pst	Outlook personal folders	2142444e	1
pvk	Microsoft private key	1ef1b5b0	1
regtrans-ms	Registry transaction file		1
rpmsg	Restricted permission message		1
saver	macOS screen saver		1
sdb	Application compatibility database	8@73646266	1
shortcut	Apple Shortcuts workflow		1
sig	Detached signature		1
swp	Vim swap file	623056494d	1
sys	System driver		1
tbb	The Bat! message base		1
tc	TrueCrypt volume		1
thumbs.db	Windows Thumbs.db		1
tnef	TNEF (winmail.dat)	789f3e22	1
vc	VeraCrypt volume		1
vmcore	Kernel crash dump (vmcore)		1
vxd	Virtual device driver		1
wab	Windows Address Book	9ccbcb8d1375d211915800c0	1
winmail.dat	TNEF (winmail.dat)	789f3e22	1
workflow	Automator workflow		1`],["Games","#DE7CC4",`nes	NES ROM (iNES)	4e45531a	1
gba	Game Boy Advance ROM	4@24ffae51699aa2213d84820a	1
pgn	Portable Game Notation		2
acf	Steam app manifest		2
asset	Unity asset (YAML)		2
bms	QuickBMS script		2
epd	Extended Position Description		2
fen	Forsyth-Edwards Notation		2
fgd	Forge Game Data		2
fspro	FMOD Studio project		2
gd	GDScript		2
gdscript	GDScript		2
gml	GameMaker Language		2
import	Godot import descriptor		2
lsl	Linden Scripting Language		2
mcfunction	Minecraft function		2
mcmeta	Minecraft metadata (JSON)		2
osu	osu! beatmap		2
prefab	Unity prefab		2
qc	QuakeC		2
rbxlx	Roblox XML place	3c726f626c6f7820	2
rbxmx	Roblox XML place	3c726f626c6f7820	2
rpy	Ren'Py script		2
rpym	Ren'Py module		2
sgf	Smart Game Format		2
sm	StepMania simfile		2
sqf	Arma SQF script		2
ssc	StepMania simfile		2
tres	Godot resource		2
tscn	Godot scene		2
uc	UnrealScript		2
unity	Unity scene (YAML)		2
vdf	Valve Data Format		2
vmf	Valve Map Format		2
vmt	Valve Material		2
wproj	Wwise project		2
wwu	Wwise project		2
yarn	Yarn Spinner dialogue		2
32x	Sega 32X ROM		1
a26	Atari 2600 ROM		1
a52	Atari 5200 ROM		1
a78	Atari 7800 ROM	1@415441524937383030	1
aas	Quake engine assets		1
agb	Game Boy Advance ROM	4@24ffae51699aa2213d84820a	1
aps	ROM / disc patch	50504633	1
assets	Unity serialized assets		1
bars	Nintendo SARC/BFRES	59617a30	1
bclim	Nintendo 3DS assets	4353544d	1
bcres	Nintendo 3DS assets	4353544d	1
bcstm	Nintendo 3DS assets	4353544d	1
bcwav	Nintendo 3DS assets	4353544d	1
bex	DeHackEd patch		1
bflim	Nintendo 3DS assets	4353544d	1
bfres	Nintendo SARC/BFRES	59617a30	1
bfstm	Nintendo SARC/BFRES	59617a30	1
bgem	Bethesda strings and materials		1
bgsm	Bethesda strings and materials		1
blb	Blorb interactive fiction package	464f524d........49465253	1
blorb	Blorb interactive fiction package	464f524d........49465253	1
bntx	Nintendo SARC/BFRES	59617a30	1
bps	BPS patch	42505331	1
brres	Nintendo BRRES	62726573	1
brsar	Nintendo U8/BRSTM	55aa382d	1
brstm	Nintendo U8/BRSTM	55aa382d	1
bs	Satellaview BS-X ROM		1
bsp	BSP map	56425350	1
bto	Bethesda game asset	57e0e05710c0c010	1
bwav	Nintendo SARC/BFRES	59617a30	1
c3p	Construct 3 project		1
cbh	ChessBase database		1
cci	Nintendo 3DS ROM (CCI)	256@4e435344	1
cfa	Nintendo 3DS CTR file archive		1
cgb	Game Boy Color ROM		1
chf	Fairchild Channel F ROM		1
col	ColecoVision ROM		1
cxi	Nintendo 3DS executable content (CXI)		1
d2i	Diablo II save	55aa55aa	1
d2p	Diablo II save	55aa55aa	1
d2s	Diablo II save	55aa55aa	1
d2x	Diablo II save	55aa55aa	1
deh	DeHackEd patch		1
dlstrings	Bethesda strings and materials		1
dm2	Quake demo		1
dm_68	Quake demo		1
dm_73	Quake demo		1
dsi	Nintendo DSi ROM		1
dsv	Emulator save		1
dtm	Dolphin TAS movie	44544d1a	1
ebo	Arma/DayZ PBO archive	0073726556	1
edat	PS3 protected data	4e504400	1
egm	Bethesda strings and materials		1
egt	Bethesda strings and materials		1
esl	Bethesda light plugin (ESL)		1
esm	Bethesda master (ESM)		1
esp	Bethesda plugin (ESP)	54455334	1
fds	Famicom Disk System image	4644531a	1
fev	FMOD Designer events	46455631	1
fm2	Emulator TAS movie	56424d1a	1
fm3	Emulator TAS movie	56424d1a	1
fmv	Emulator TAS movie	56424d1a	1
fuz	Bethesda game asset	57e0e05710c0c010	1
gb	Game Boy ROM	260@ceed6666cc0d000b03730083	1
gbc	Game Boy Color ROM		1
gblorb	Blorb interactive fiction package	464f524d........49465253	1
gci	GameCube memory card save		1
gen	Sega Mega Drive / Genesis ROM	256@53454741	1
gg	Sega Game Gear ROM		1
gm81	GameMaker project		1
gme	DexDrive memory card	3132332d3435362d535444	1
gmk	GameMaker project		1
gmv	Emulator TAS movie	56424d1a	1
gmz	GameMaker project		1
gxt	GTA RenderWare asset		1
hkx	Bethesda game asset	57e0e05710c0c010	1
ifp	GTA RenderWare asset		1
ilstrings	Bethesda strings and materials		1
ipk3	ZDoom IPK3 resource pack		1
ipk7	ZDoom PK7 resource pack		1
itv	Intellivision ROM		1
j64	Atari Jaguar ROM		1
jag	Atari Jaguar ROM		1
kf	Bethesda game asset	57e0e05710c0c010	1
lip	Bethesda game asset	57e0e05710c0c010	1
litematic	Litematica schematic		1
lmp	Quake lump		1
lmt	RPG Maker 2000/2003 data	0a	1
lmu	RPG Maker 2000/2003 data	0a	1
lnx	Atari Lynx ROM	4c594e58	1
locres	Unreal localization resource	0e147475674a03fc4a15909d	1
lsd	RPG Maker 2000/2003 data	0a	1
lsmv	Emulator TAS movie	56424d1a	1
ltm	Emulator TAS movie	56424d1a	1
lynx	Atari Lynx ROM	4c594e58	1
m64	Emulator TAS movie	56424d1a	1
mc2	PS2 memory card image	536f6e7920505332204d656d	1
mca	Minecraft Anvil region		1
mcaddon	Minecraft Bedrock pack		1
mcd	PS1 memory card image		1
mcpack	Minecraft Bedrock pack		1
mcr	Minecraft region (McRegion)		1
mcstructure	Minecraft Bedrock structure		1
mctemplate	Minecraft Bedrock structure		1
mcworld	Minecraft Bedrock pack		1
mdr	Quake engine assets		1
min	Pokemon Mini ROM		1
mmv	Emulator TAS movie	56424d1a	1
n64	Nintendo 64 ROM (little-endian)	40123780	1
ndd	Nintendo 64DD disk		1
nds	Nintendo DS ROM	192@24ffae51699aa2213d84820a	1
ngp	Neo Geo Pocket ROM		1
nsz	Nintendo Switch compressed package		1
o2	Magnavox Odyssey 2 ROM		1
obx	Atari 8-bit executable		1
osz	osu! beatmap package		1
p00	C64 PC64 program file	43363446696c65	1
p3d	Arma texture/model		1
paa	Arma texture/model		1
pac	Arma texture/model		1
pbo	Arma/DayZ PBO archive	0073726556	1
pce	PC Engine / TurboGrafx-16 ROM		1
pk3	Quake/Doom 3 pak		1
pk4	Quake/Doom 3 pak		1
pk7	ZDoom PK7 resource pack		1
plr	Terraria player file		1
ppf	ROM / disc patch	50504633	1
prg	C64 program		1
ps2	PS2 memory card image	536f6e7920505332204d656d	1
pzx	ZX Spectrum snapshot or tape	5a585354	1
rbxl	Roblox place (binary)	3c726f626c6f7821	1
rbxm	Roblox model (binary)		1
rec	Age of Empires recorded game		1
rgss2a	RPG Maker data	524753534144	1
rgss3a	RPG Maker data	524753534144	1
rgssad	RPG Maker data	524753534144	1
rmmzsave	RPG Maker MV save		1
rom	ROM image		1
rpf	RAGE package	52504637	1
rpgmvm	RPG Maker MV save		1
rpgmvw	RPG Maker MV save		1
rpgsave	RPG Maker MV save		1
rpx	Wii U executable / archive		1
rup	ROM / disc patch	50504633	1
rvdata	RPG Maker data	524753534144	1
rvdata2	RPG Maker data	524753534144	1
rvmat	Arma texture/model		1
rxdata	RPG Maker data	524753534144	1
rzx	ZX Spectrum snapshot or tape	5a585354	1
s00	C64 PC64 program file	43363446696c65	1
sarc	Nintendo SARC/BFRES	59617a30	1
sc2map	StarCraft II map	4d50511b	1
sc2mod	StarCraft II map	4d50511b	1
sc2replay	StarCraft II replay	4d50511b	1
sc2save	StarCraft II map	4d50511b	1
schem	Sponge schematic		1
schematic	Minecraft schematic		1
scx	Age of Empires scenario		1
sdat	PS3 protected data	4e504400	1
sfc	SNES / Super Famicom ROM		1
sfo	PlayStation param.sfo	00505346	1
sg	Sega SG-1000 ROM		1
sga	Relic SGA archive	5f41524348495645	1
sgb	Game Boy ROM	260@ceed6666cc0d000b03730083	1
sgx	PC Engine / TurboGrafx-16 ROM		1
ska	Quake engine assets		1
skc	Quake engine assets		1
sl2	Dark Souls save		1
smc	SNES / Super Famicom ROM		1
sms	Sega Master System ROM	32752@544d522053454741	1
smv	Emulator TAS movie	56424d1a	1
sna	ZX Spectrum SNA snapshot		1
sp2	Quake engine assets		1
srl	Nintendo DS ROM	192@24ffae51699aa2213d84820a	1
srm	Emulator save RAM		1
swc	SNES / Super Famicom ROM		1
szs	Nintendo SARC/BFRES	59617a30	1
szx	ZX Spectrum snapshot or tape	5a585354	1
tgc	GameCube mini disc		1
tri	Bethesda strings and materials		1
txd	GTA RenderWare asset		1
u00	C64 PC64 program file	43363446696c65	1
u8	Nintendo U8/BRSTM	55aa382d	1
uasset	Unreal Engine asset	c1832a9e	1
uax	Unreal package		1
ubulk	Unreal Engine project		1
uexp	Unreal Engine export data		1
ulx	Glulx game file	476c756c	1
umap	Unreal Engine map		1
unf	UNIF NES ROM	554e4946	1
unif	UNIF NES ROM	554e4946	1
unity3d	Unity web player bundle	556e6974794653	1
upk	Unreal package		1
uplugin	Unreal Engine project		1
uproject	Unreal Engine project		1
ups	UPS patch	55505331	1
uptnl	Unreal Engine project		1
usmap	Unreal Engine project		1
utx	Unreal package		1
v64	Nintendo 64 ROM (byte-swapped)	37804012	1
vbm	Emulator TAS movie	56424d1a	1
vec	Vectrex ROM		1
vm1	PSP/PS3 memory card	00504d56	1
vm2	PSP/PS3 memory card	00504d56	1
vmp	PSP/PS3 memory card	00504d56	1
vms	Dreamcast VMS save		1
vmu	Dreamcast VMU image		1
w3g	Warcraft III replay and objects	576172637261667420494949	1
w3m	Warcraft III map	484d3357	1
w3n	Warcraft III replay and objects	576172637261667420494949	1
w3o	Warcraft III replay and objects	576172637261667420494949	1
w3t	Warcraft III replay and objects	576172637261667420494949	1
w3u	Warcraft III replay and objects	576172637261667420494949	1
w3x	Warcraft III map	484d3357	1
w3z	Warcraft III replay and objects	576172637261667420494949	1
wal	Quake engine assets		1
wrp	Arma texture/model		1
ws	WonderSwan ROM		1
wsc	WonderSwan ROM		1
wua	Wii U executable / archive		1
xci	Nintendo Switch cartridge image	256@48454144	1
xcrd	Xbox virtual drive	512@6d7366742d787664	1
xcz	Compressed Switch cartridge image		1
xdelta	ROM / disc patch	50504633	1
xex-atari	Atari 8-bit executable		1
xnb	XNA Content Binary		1
xvc	Xbox virtual drive	512@6d7366742d787664	1
xvd	Xbox virtual drive	512@6d7366742d787664	1
xwm	Bethesda game asset	57e0e05710c0c010	1
ybn	GTA V resource	52534337	1
ydd	GTA V resource	52534337	1
ydr	GTA V resource	52534337	1
yft	GTA V resource	52534337	1
ymap	GTA V resource	52534337	1
ymt	GTA V resource	52534337	1
ypf	YPF archive	59504600	1
ytd	GTA V resource	52534337	1
ytyp	GTA V resource	52534337	1
yymps	GameMaker project		1
yyp	GameMaker project		1
yyz	GameMaker project		1
z3	Z-machine story file		1
z4	Z-machine story file		1
z5	Z-machine story file		1
z6	Z-machine story file		1
z64	Nintendo 64 ROM (big-endian)	80371240	1
z8	Z-machine story file		1
z80	ZX Spectrum Z80 snapshot		1
zblorb	Blorb interactive fiction package	464f524d........49465253	1`]];var y=[],dt=Pe.map(([t,e,n],o)=>{let a=y.length;return n.split(`
`).forEach(i=>{let[l,c,u,m]=i.split("	");y.push({ext:l,label:c,sig:u,how:+m,g:o,i:y.length})}),{name:t,color:e,from:a,to:y.length}}),Dt=new Map(y.map(t=>[t.ext,t])),Ce="#1D3156",Jt=t=>[1,3,5].map(e=>parseInt(t.slice(e,e+2),16)),an=(t,e,n)=>`rgb(${t.map((o,a)=>Math.round(o+(e[a]-o)*n)).join()})`,on=Jt("#16233F"),yt=dt.map(t=>[0,.62,.4,.14,0].map(e=>an(Jt(t.color),on,e))),we=t=>{let[e,n,o]=t.map(a=>(a/255)**2.2);return .2126*e+.7152*n+.0722*o},rn=yt.map(t=>t.map(e=>{let n=we(e.match(/\d+/g).map(Number));return 1.05/(n+.05)>(n+.05)/(we(Jt(Ce))+.05)}));function Ee(t,{onpick:e,ongroup:n}){let o=Me(t,2),a=0,i=0,l=1,c=1,u=80,m=0,D=0,C=-1,Z=0,S=0,O=0,U=null,W=0,L=-1,N=!1,K=0,gt=0,Ht="",et=()=>{let[,r,s]=o();r===a&&s===i||(a=r,i=s,l=Math.max(4,Math.round(a/(a<600?74:a<1e3?84:96))),u=a/l,c=Math.ceil(y.length/l))},rt=(r,s,b)=>{let f=Math.min(b,s*.2/Math.max(r,1)),p=.2,g=400;for(let T=0;T<26;T++){let P=(p+g)/2;f*r+(b-f)*P*Math.atan(r/P)<s?p=P:g=P}return{thin:f,k:p}},nn=()=>{let r=Math.min(u*1.2,i*.27),s=V(r/2,i-r/2,c>1?m/(c-1):0);return{top:r,mid:s,up:rt(m+.5,s,r),dn:rt(c-m-.5,i-s,r)}},$=null,nt=r=>{let s=Math.abs(r),b=r<0?$.up:$.dn;return Math.sign(r)*(b.thin*s+($.top-b.thin)*b.k*Math.atan(s/b.k))},Se=r=>{let s=0,b=c,f=Math.abs(r),p=Math.sign(r)||1;for(let g=0;g<22;g++){let T=(s+b)/2;Math.abs(nt(T*p))<f?s=T:b=T}return p*s},qt=r=>{let s=r*u;if(S<.01||C<0)return s;let b=(s-C)/u,f=1+.9*S,p=P=>P+(f-1)*1.15*Math.atan(P/1.15),g=p(-C/u),T=p((a-C)/u);return(p(b)-g)/(T-g)*a};function ke(r){if(K=0,et(),!a||!i)return;let[s]=o(),b=Math.min(60,r-gt);gt=r;let f=at.matches?1:1-Math.exp(-b/90);m=Math.abs(D-m)<.004?D:V(m,D,f),S=Math.abs(O-S)<.005?O:V(S,O,f),W=V(W,U?1:0,f),$=nn(),s.clearRect(0,0,a,i);let p=$.mid,g=Math.max(0,Math.floor(m-14)),T=Math.min(c,Math.ceil(m+14)),P=h(u*.04,2.5,5),ht=(z,k,G)=>{for(let x=z;G>0?x<k:x>k;x+=G*2){let B=Se(x-p),R=Math.round(m+B);if(R<0||R>=c)continue;let I=y[R*l],J=y[Math.min(y.length-1,R*l+l-1)],Qt=.5+.5*(R*7%5)/4;if(s.globalAlpha=.35+.5*Qt,I.g===J.g)s.fillStyle=yt[I.g][3],s.fillRect(0,x,a,1.4);else{let kt=dt[I.g].to-R*l;s.fillStyle=yt[I.g][3],s.fillRect(0,x,kt*u,1.4),s.fillStyle=yt[J.g][3],s.fillRect(kt*u,x,a-kt*u,1.4)}}s.globalAlpha=1},Ut=p+nt(g-m-.5),Kt=p+nt(T-m-.5);g>0&&ht(Math.floor(Ut),Math.max(0,p+nt(-m-.5)),-1),T<c&&ht(Math.ceil(Kt),Math.min(i,p+nt(c-m-.5)),1),s.textBaseline="top";let St=null;for(let z=g;z<T;z++){let k=p+nt(z-m-.5),G=p+nt(z-m+.5),x=G-k;if(!(G<0||k>i))for(let B=0;B<l;B++){let R=y[z*l+B];if(!R)break;let I=qt(B),J=qt(B+1)-I;R===U&&(St=[R,I,k,J,x]),xe(s,R,I+P/2,k+Math.min(P,x*.3)/2,J-P,x-Math.min(P,x*.3),1)}}if(St&&W>.01){let[z,k,G,x,B]=St,R=1+.34*W,I=Math.max(x,$.top/1.2)*R,J=I*1.2,Qt=h(k+x/2-I/2,6,a-I-6),kt=h(G+B/2-J/2,6,i-J-6);s.save(),s.shadowColor="rgba(4,10,24,.55)",s.shadowBlur=26*W,s.shadowOffsetY=10*W,xe(s,z,Qt,kt,I,J,1,!0),s.restore()}let st=y[h(Math.round(m),0,c-1)*l].g;st!==L&&(L=st,n(dt[st])),(m!==D||S!==O||W>.01&&W<.99)&&Q()}function xe(r,s,b,f,p,g,T,P){if(g<1||p<2)return;let ht=P?4:s.how,Ut=Math.min(p*.1,g*.22,9);if(r.fillStyle=yt[s.g][ht],g>9?(r.beginPath(),r.roundRect?r.roundRect(b,f,p,g,Ut):r.rect(b,f,p,g),r.fill()):r.fillRect(b,f,p,g),P&&(r.shadowColor="transparent"),g<15)return;let Kt=rn[s.g][ht],St=s.ext.length,st=Math.min(g*.52,p*.27,(p-12)/(St*.5));if(!(st<7)){if(r.globalAlpha=h((g-15)/14),r.fillStyle=Kt?"#fff":Ce,r.font=`800 ${st}px Archivo,system-ui,sans-serif`,r.fillText(s.ext,b+Math.max(5,p*.09),f+Math.min(g*.14,p*.1)+(g<34?0:1),p-9),P&&p>60){r.font=`500 ${Math.max(9.5,p*.092)}px Archivo,system-ui,sans-serif`;let z=(s.label.toLowerCase()===s.ext?dt[s.g].name:s.label).split(" "),k="",G=f+g*.44;for(let x of z){let B=k?k+" "+x:x;if(r.measureText(B).width>p*.84&&k){if(r.fillText(k,b+p*.09,G),G+=p*.115,k=x,G>f+g-p*.1){k="";break}}else k=B}k&&r.fillText(k,b+p*.09,G)}r.globalAlpha=1}}let Q=()=>{!K&&N&&(K=requestAnimationFrame(ke))},ye=(r,s)=>{if(!$)return null;let b=Math.round(m+Se(s-$.mid)),f=0;for(;f<l-1&&qt(f+1)<r;)f++;return y[h(b,0,c-1)*l+f]||null},Ae=r=>{U=r,W=0,e(r),Q()},it=null;t.addEventListener("pointermove",r=>{let s=t.getBoundingClientRect();C=r.clientX-s.left,Z=r.clientY-s.top,(r.pointerType==="mouse"||it)&&(O=1),Q()}),t.addEventListener("pointerleave",()=>{O=0,Q()}),t.addEventListener("pointerdown",r=>{let s=t.getBoundingClientRect();it=[r.clientX,r.clientY],C=r.clientX-s.left,O=1,Q()});for(let r of["pointerup","pointercancel"])t.addEventListener(r,s=>{if(r==="pointerup"&&it&&Math.hypot(s.clientX-it[0],s.clientY-it[1])<9){let b=t.getBoundingClientRect(),f=ye(s.clientX-b.left,s.clientY-b.top);f&&Ae(f===U?null:f)}it=null,s.pointerType!=="mouse"&&(O=0,Q())});return new ResizeObserver(()=>{Ht="",Q()}).observe(t),{get rows(){return et(),c},get cols(){return et(),l},turn(r){et(),D=r*(c-1),at.matches&&(m=D),Q()},show(r){r!==N&&(N=r,r&&(gt=performance.now(),Q()))},pick:Ae,at:ye,get picked(){return U},where:r=>(et(),c>1?Math.floor(r.i/l)/(c-1):0),draw:ke}}var De=[{k:"sniff",path:"viewer/src/core/detect.ts",from:16,to:17,of:387,lines:[[16,'  S("image/png", "png", "89 50 4E 47 0D 0A 1A 0A"),'],[17,'  S("image/jpeg", "jpg", "FF D8 FF"),'],[0,""],[138,"function matchAt(head: Uint8Array, bytes: Uint8Array, mask: Uint8Array, offset: number): boolean {"],[139,"  if (head.length < offset + bytes.length) return false;"],[140,"  for (let i = 0; i < bytes.length; i++) if (mask[i] && head[offset + i] !== bytes[i]) return false;"],[141,"  return true;"],[142,"}"],[143,""],[144,"export function matchMagic(head: Uint8Array): Signature | null {"],[145,"  for (const c of compiled) if (matchAt(head, c.bytes, c.mask, c.s.offset)) return c.s;"],[146,"  return null;"],[147,"}"],[0,""],[310,"  const sig = matchMagic(head);"],[311,"  if (sig) {"],[312,"    mime = sig.mime; dext = sig.ext;"]]},{k:"search",path:"app/src/main/java/io/github/mbaliga/fylz/search/SearchQuery.kt",from:95,to:106,of:167,lines:[[95,'token.startsWith("type:", ignoreCase = true) ->'],[96,'    parseKind(token.substring("type:".length))?.let(kinds::add)'],[97,""],[98,'token.startsWith("size:", ignoreCase = true) -> {'],[99,'    val match = SIZE_PATTERN.find(token.substring("size:".length).trim())'],[100,"    if (match != null) {"],[101,"        val (operator, number, unit) = match.destructured"],[102,'        val multiplier = UNIT_MULTIPLIERS[unit.lowercase().ifEmpty { "b" }] ?: 1L'],[103,"        val bytes = (number.toDouble() * multiplier).toLong()"],[104,'        if (operator == ">") minSize = bytes else maxSize = bytes'],[105,"    }"],[106,"}"]]},{k:"rename",path:"app/src/main/java/io/github/mbaliga/fylz/operations/FileTools.kt",from:109,to:115,of:277,lines:[[109,"/**"],[110," * Executes a rename set in two phases: original names -> unique temporary names -> final names."],[111," *"],[112," * This supports swaps and cycles without collisions. Any failure triggers a best-effort rollback"],[113," * to the original names. If rollback itself is incomplete, the journal marks the operation as"],[114," * NEEDS_ATTENTION instead of claiming a clean failure."],[115," */"],[0,""],[180,"            steps.forEach { step ->"],[181,"                coroutineContext.ensureActive()"],[182,"                check(step.document.renameTo(step.temporaryName)) {"],[183,'                    "Unable to stage ${step.plan.oldName} for batch rename."'],[184,"                }"],[185,"                step.staged = true"],[186,"            }"],[187,""],[188,"            steps.forEach { step ->"],[189,"                coroutineContext.ensureActive()"],[190,"                check(step.document.renameTo(step.plan.newName)) {"],[191,'                    "Unable to rename ${step.plan.oldName} to ${step.plan.newName}."'],[192,"                }"],[193,"                step.finalized = true"],[194,"            }"]]},{k:"bin",path:"app/src/main/java/io/github/mbaliga/fylz/operations/RecycleBinService.kt",from:39,to:40,of:424,lines:[[39,'val displayName = source.name ?: "untitled"'],[40,"val sourceSize = source.length().takeIf { it >= 0L }"],[41,"var operation = FileOperation("],[42,"    type = FileOperationType.RECYCLE,"],[43,"    items = listOf("],[44,"        OperationItem("],[45,"            source = sourceUri,"],[46,"            destination = recycleRootUri,"],[47,"            displayName = displayName,"],[48,"            expectedBytes = sourceSize,"],[49,"            state = OperationState.PREFLIGHT,"],[50,"        ),"],[51,"    ),"],[52,"    state = OperationState.PREFLIGHT,"],[53,")"],[54,"journal.put(operation)"]]},{k:"allow",path:"app/src/main/AndroidManifest.xml",from:5,to:10,of:152,lines:[[5,'<uses-permission android:name="android.permission.INTERNET" />'],[6,'<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />'],[7,'<uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />'],[8,"<!-- Normal (non-dangerous) permission, no runtime request needed: required for"],[9,"     HyleTabHaptics.settle()'s direct VibratorManager.vibrate() call. -->"],[10,'<uses-permission android:name="android.permission.VIBRATE" />'],[0,""],[27,"<uses-permission"],[28,'    android:name="android.permission.MANAGE_EXTERNAL_STORAGE"'],[29,'    tools:ignore="ScopedStorage" />']]}];ve();var sn="https://github.com/mbaliga/Fyl-Manager/blob/main/",mt=d(".rig"),cn=d(".rig .hold"),Pt=d(".hero"),Be=d(".plate"),je=d(".room"),ut=d(".shield"),Et=document.documentElement,We=()=>innerWidth<700,Ne=matchMedia("(hover:none) and (pointer:coarse)").matches,tt=document.createElement("iframe");tt.src="../live/fylz/index.html?page&theme=light";tt.title="Fylz, running";tt.allow="autoplay";d(".view").append(tt);var E=t=>{tt.contentWindow&&tt.contentWindow.postMessage({set:t},"*")},Ct=!1,Yt=[],Ot=t=>{Ct?E(t):Yt.push(t)},w=[{id:"hero",tab:"",w:.9,go:()=>({open:"lighthouse.glb",spin:se})},{id:"glb",tab:"3D",w:.8,go:()=>Gt==="lighthouse.glb"?null:{open:"lighthouse.glb",spin:1}},{id:"dxf",tab:"Drawing",w:.8,go:()=>({open:"cottage.dxf"})},{id:"mp4",tab:"Video",w:.8,go:()=>({open:"beam at dusk.mp4",play:1})},{id:"sqlite",tab:"Database",w:.8,go:()=>({open:"lights.sqlite"})},{id:"7z",tab:"Archive",w:.8,go:()=>({open:"north head charts.7z"})},{id:"lie",tab:"Disguise",w:.9,go:()=>({open:"holiday.txt"})},{id:"find",tab:"Search",w:2,go:()=>(te=-1,null)},{id:"rename",tab:"Rename",w:1.7,go:()=>(pt=null,null)},{id:"log",tab:"Journal",w:.9,go:()=>({journal:1})},{id:"bin",tab:"Bin",w:1.1,go:()=>[{recycle:["beam.gif","buoy-17.bin","foghorn.mp3"]},{place:2}]}],_t=w.reduce((t,e)=>t+e.w,0);{let t=0;for(let e of w)e.a=t/_t,t+=e.w,e.b=t/_t}mt.style.height=`calc(${100+_t*78}vh)`;var F=0,Y=0,wt=0,Le=0,se=!0,Gt="",te=-1,pt=null,q=null,dn=!0,ee=0,ce=!1,At=d(".tabs");w.forEach((t,e)=>{if(!t.tab)return;let n=document.createElement("li"),o=document.createElement("button");o.type="button",o.textContent=t.tab,o.onclick=()=>{q=null,le(e)},n.append(o),At.append(n),t.btn=o});var de=t=>d(`.c[data-s="${t}"]`),le=(t,e="auto")=>{let n=w[t];scrollTo({top:mt.offsetTop+(n.a+(n.b-n.a)*(t?.3:0))*(mt.offsetHeight-innerHeight),behavior:e})};X(".c h2").forEach(t=>t.classList.toggle("long",t.textContent.length>8));var ze=0,ln=()=>{let t=Be.offsetTop,e=Pt.offsetTop+Pt.offsetHeight+(We()?18:26);ze=h(e-t,60,innerHeight*.66)};function pe(){let t=w[0],e=ct(0,1,h((wt-t.a)/(t.b-t.a)*1.12));Et.classList.contains("full")||(Be.style.transform=`translateY(${(1-e)*ze}px)`),Pt.style.transform=`translateY(${-e*innerHeight*.34}px)`,Pt.style.opacity=h(1-e*1.9),Pt.style.visibility=e>.6?"hidden":""}function Xe(){let t=mt.getBoundingClientRect();wt=h(-t.top/Math.max(1,t.height-innerHeight)),dn=t.bottom>40,pe();let e=w.findIndex(a=>wt<a.b);e<0&&(e=w.length-1),e!==Y&&(Y=e,clearTimeout(Le),Le=setTimeout(pn,120));let n=w[F],o=h((wt-n.a)/(n.b-n.a));F===Y&&Ve(n,o),En(),Ye(),Ze()}var Lt="Harbour-",Zt=["the red photos","big videos from last month","pdfs that mention invoice","drawings and 3d models"];function Ve(t,e){if(!(!Ct||q)){if(t.id==="glb"&&Gt==="lighthouse.glb"){let n=e*2.6,o=n-ee;Math.abs(o)>.02&&(ee=n,E({turn:o}))}if(t.id==="find"&&!ce){let n=Math.min(Zt.length-1,Math.floor(h(e,0,.999)*Zt.length));n!==te&&(te=n,He(Zt[n]))}if(t.id==="rename"){let n=h(Math.round((e-.08)/.5*Lt.length),1,Lt.length),o=e>.82,a=o?"!":Lt.slice(0,n);if(a!==pt){let i=pt;pt=a,E(o?{rename:Lt,applyRename:1}:i==="!"?{close:1,rename:a}:{rename:a})}}}}var He=t=>{E({find:t,shelf:1}),X(".opts button",de("find")).forEach(e=>e.setAttribute("aria-pressed",e.textContent===t))};X(".opts button",de("find")).forEach(t=>{t.setAttribute("aria-pressed",!1),t.onclick=()=>{ce=!0,He(t.textContent)}});d("[data-shred]").onclick=()=>E({shred:1});d("[data-back]").onclick=()=>E({restoreAll:1});function Bt(){let t=q?"own":w[F].id;X(".c").forEach(e=>e.classList.toggle("on",e.dataset.s===t)),w.forEach((e,n)=>{if(e.btn)if(!q&&n===F){e.btn.setAttribute("aria-current","step");let o=e.btn.parentNode;At.scrollWidth>At.clientWidth&&At.scrollTo({left:o.offsetLeft-(At.clientWidth-o.offsetWidth)/2,behavior:at.matches?"auto":"smooth"})}else e.btn.removeAttribute("aria-current")}),X(".i>button[aria-expanded=true]",cn).forEach(e=>e.setAttribute("aria-expanded","false"))}function pn(){if(Y!==F){if(q&&Math.abs(Y-q.at)<1){F=Y,Bt();return}w[F].id==="bin"&&Ot({restoreAll:1}),w[F].id==="rename"&&pt&&pt!=="!"&&Ot({close:1}),q=null,F=Y,ce=!1,Bt(),qe()}}function qe(){if(!Ct)return;let t=w[F].go();ee=0,[].concat(t||[]).forEach(E),se=!1;let e=w[F];Ve(e,h((wt-e.a)/(e.b-e.a)))}addEventListener("message",t=>{let e=t.data;if(!(!tt.contentWindow||t.source!==tt.contentWindow||!e||e.live!=="fylz")){if(e.ready&&!Ct){Ct=!0;let n=Yt;Yt=[],n.length?n.forEach(E):F?qe():(Gt="lighthouse.glb",se=!1)}e.opened&&(Gt=e.opened.name,e.opened.mine?mn(e.opened):q&&q.sample&&(q.label=e.opened.label)),e.over&&bt(!0),e.wants&&!Et.classList.contains("full")&&be(!0)}});var Ue=t=>t<1024?t+" bytes":t<1048576?(t/1024).toFixed(1)+" KB":(t/1048576).toFixed(1)+" MB",Tt=1;function me(t){q={at:Tt,...t},Y=F=Tt;let e=de("own"),n=d("h2",e);n.textContent=t.ext&&t.ext.length<10?"."+t.ext:t.ext?"."+t.ext.slice(0,9):"No name tag",n.classList.toggle("long",n.textContent.length>8),d("p",e).textContent=t.text,Bt();let o=mt.getBoundingClientRect(),a=w[Tt],i=h(-o.top/Math.max(1,o.height-innerHeight));(i<a.a+.004||i>a.b||o.bottom<innerHeight)&&le(Tt,at.matches||Math.abs(i-a.a)>.15?"auto":"smooth")}function mn(t){let e=t.real&&t.ext&&t.real!==t.ext&&!/^(jpe?g|tiff?|htm|gz)$/.test(t.real)?` The name says .${t.ext}, the bytes say ${t.real.toUpperCase()}.`:"";me({ext:t.ext||t.real,text:`${t.name.length>42?t.name.slice(0,40)+"\u2026":t.name}, ${Ue(t.size)}. ${t.label}.${e} It was read here and went nowhere.`})}function jt(t){if(t=[...t].filter(Boolean),!t.length)return;let e=t[0],n=/\.([^.]{1,12})$/.exec(e.name);me({ext:n?n[1].toLowerCase():"",text:`${e.name}, ${Ue(e.size)}.`}),Ot({files:t})}d(".pick input").onchange=t=>{jt(t.target.files),t.target.value=""};var Te=d(".drop"),fe=t=>t.dataTransfer&&[...t.dataTransfer.types].includes("Files"),Re=0,bt=t=>{clearTimeout(Re),Te.hidden=!t,Te.classList.toggle("on",t),t&&(Re=setTimeout(()=>bt(!1),4e3))};addEventListener("dragenter",t=>{fe(t)&&(t.preventDefault(),bt(!0))});addEventListener("dragover",t=>{fe(t)&&(t.preventDefault(),t.dataTransfer.dropEffect="copy",bt(!0))});addEventListener("dragleave",t=>{t.relatedTarget||bt(!1)});var fn=async t=>{let e=[...t.items||[]].map(a=>a.webkitGetAsEntry&&a.webkitGetAsEntry()).filter(Boolean);if(!e.some(a=>a.isDirectory))return[...t.files];let n=[],o=async a=>{if(!(n.length>=400))if(a.isFile)n.push(await new Promise((i,l)=>a.file(i,l)));else{let i=a.createReader();for(;;){let l=await new Promise((c,u)=>i.readEntries(c,u));if(!l.length)break;for(let c of l)await o(c)}}};for(let a of e)try{await o(a)}catch{}return n};addEventListener("drop",async t=>{fe(t)&&(t.preventDefault(),bt(!1),jt(await fn(t.dataTransfer)))});addEventListener("paste",t=>{if(/^(INPUT|TEXTAREA)$/.test(t.target.tagName)&&t.target.type!=="file")return;let e=t.clipboardData;if(!e)return;let n=e.getData("text/plain");e.files.length?(t.preventDefault(),jt(e.files)):n&&n.trim()&&(t.preventDefault(),jt([new File([n],"pasted.txt",{type:"text/plain"})]))});var ue=d(".big"),j=null,_=!1;Ne&&(ut.hidden=!1,ue.hidden=!1);var ne=t=>{let e=je.getBoundingClientRect();return[t.clientX-e.left,t.clientY-e.top]};ut.addEventListener("pointerdown",t=>{j=[t.clientX,t.clientY,performance.now()],_=!1});ut.addEventListener("pointermove",t=>{if(!j)return;let e=t.clientX-j[0],n=t.clientY-j[1];if(!_&&Math.abs(e)>8&&Math.abs(e)>Math.abs(n)){_=!0;let o=je.getBoundingClientRect();E({drag:["down",j[0]-o.left,j[1]-o.top]})}_&&E({drag:["move",...ne(t)]})});ut.addEventListener("pointerup",t=>{j&&(_?E({drag:["up",...ne(t)]}):Math.hypot(t.clientX-j[0],t.clientY-j[1])<9&&performance.now()-j[2]<500&&E({tap:ne(t)}),j=null,_=!1)});ut.addEventListener("pointercancel",()=>{_&&E({drag:["up",0,0]}),j=null,_=!1});function be(t){Et.classList.toggle("full",t),ut.hidden=t||!Ne,ue.setAttribute("aria-label",t?"Back to the page":"Use the app full screen"),t||pe()}ue.onclick=()=>be(!Et.classList.contains("full"));addEventListener("keydown",t=>{t.key==="Escape"&&Et.classList.contains("full")&&be(!1)});var un="M0.819788 10.7597C0.377473 4.9543 4.96868 0 10.7909 0H52.5597C55.9518 0 59.1127 1.71958 60.9554 4.5675L66.0446 12.4325C67.8873 15.2804 71.0482 17 74.4403 17H128.295C134.086 17 138.666 21.903 138.272 27.6802L133.635 95.68C133.278 100.927 128.917 105 123.659 105H17.2671C12.0389 105 7.69316 100.973 7.29598 95.76L0.819788 10.7597Z",Ie=`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 139 105' preserveAspectRatio='none'><path d='${un}'/></svg>`)}") 0 0/100% 100% no-repeat`,Ke=[[28,19.34,-15],[37,21.34,-3],[74,23.34,10]],bn={doc:["#5B8DEF","#3659B8"],pic:["#F0657A","#B03A5B"],vid:["#5463C9","#1F2A5C"],snd:["#3FBF7F","#1F7F55"],app:["#E8A93C","#B8741F"],cad:["#E8583C","#A8321C"],dat:["#8C6FD0","#5A3FA0"]},Wt=(t,e)=>{let n=document.createElement("i");return n.className=e,e==="fr"&&(n.style.mask=Ie,n.style.webkitMask=Ie),t.append(n),n};function Qe(t,e,n){let o=document.createElement("div");o.className="pg",o.style.background=`linear-gradient(135deg,${bn[n]})`;let a=document.createElement("b"),i=document.createElement("span");return a.textContent=t,i.textContent=e,o.append(a,i),o}var Nt=[["ZIP","archives","app"],["STL","models","cad"],["PDF","reading","doc"],["DXF","drawings","cad"],["MP4","video","vid"],["DB","databases","dat"],["MP3","music","snd"],["PSD","pictures","pic"],["MD","notes","doc"],["7Z","more archives","app"],["TTF","fonts","dat"],["A to B","renaming","doc"]],ot=d(".why"),gn=d(".desk"),zt=document.createElement("div"),ge=Nt.map(t=>Qe(...t));zt.className="fl";var hn=Wt(zt,"bk"),Je=document.createElement("div"),Xt=document.createElement("div");Xt.className="fl";var Rt=Wt(Xt,"fr");gn.append(zt,Je,Xt);Je.append(...ge);var ae=null;function Sn(){let t=ot.clientWidth,e=d(".hold",ot).clientHeight,n=d(".say",ot).offsetTop+d(".say",ot).offsetHeight,o=h(t*.05,20,84),a=t<700?6:12,i=Nt.length/a,l=e-n,c=Math.min((t-o*2)/(a*1.16-.16),104,l*(t<700?.145:.21)),u=c*1.111,m=n+h(l*.07,14,40),D=i*u+(i-1)*10,C=e-(m+D)-26,Z=Math.min(C*.92*139/124,t*.62,560),S=Z/139,O=(t-Z)/2,U=e-124*S-h(e*.035,14,40),W=a>1?(t-o*2-a*c)/(a-1):0;ae={w:t,h:e,u:S,fx:O,fy:U,pw:c};for(let L of[zt,Xt])L.style.width=139*S+"px",L.style.height=124*S+"px",L.style.transform=`translate(${O}px,${U}px)`;hn.style.cssText=`left:${9*S}px;top:${11*S}px;width:${122*S}px;height:${113*S}px`,Rt.style.left="0",Rt.style.top=19*S+"px",Rt.style.width=139*S+"px",Rt.style.height=105*S+"px",ge.forEach((L,N)=>{let K=74.7*S,gt=83*S,Ht=N%a,et=Math.floor(N/a);L.style.width=K+"px",L.style.height=gt+"px",L.firstChild.style.fontSize=K*(Nt[N][0].length>4?.2:.29)+"px",L.lastChild.style.fontSize=Math.max(K*.145,12.5*K/c)+"px";let rt=Ke[N%3];L.from=[o+Ht*(c+W),m+et*(u+10),0,c/K],L.to=[O+(rt[0]+(N*7%5-2)*.8)*S,U+(rt[1]+N*5%4*.7)*S,rt[2]+(N*3%5-2)*1.1,1]}),Ze()}function Ze(){if(!ae)return;let t=ot.getBoundingClientRect();if(t.bottom<-50||t.top>innerHeight+50)return;let e=at.matches?1:h((xt(ot)-.06)/.84);ge.forEach((n,o)=>{let a=h((e*(Nt.length+2.4)-o)/3.2),i=ct(0,.7,a),l=ct(.42,1,a),c=n.from,u=n.to,m=Math.min(u[1]-62*ae.u,c[1]),D=V(c[0],u[0],i),C=V(V(c[1],m,i),u[1],l),Z=V(c[3],u[3],ct(0,.85,a));n.style.transform=`translate(${D}px,${C}px) rotate(${V(0,u[2],ct(.3,1,a))}deg) scale(${Z})`})}{let t=d(".fold"),e=[["STL","","cad"],["PDF","","doc"],["MP4","","vid"]].map(a=>Qe(...a)),n=Wt(t,"bk");t.append(...e);let o=Wt(t,"fr");t.classList.add("fl2"),n.style.cssText+=";position:absolute;left:6.5%;top:8.9%;width:87.8%;height:91.1%;border-radius:7%/8%;background:#3f6fd0",o.style.cssText+=";position:absolute;left:0;top:15.3%;width:100%;height:84.7%;background:#f8efe2e6",e.forEach((a,i)=>{let l=Ke[i];a.style.cssText+=`;position:absolute;width:53.7%;height:67%;left:${(l[0]+[-6,2,8][i])/1.39}%;top:${(l[1]-14)/1.24}%;transform:rotate(${l[2]}deg)`,a.firstChild.style.fontSize="30px"})}var $e=d(".turn canvas"),ft=d(".turn"),oe=d(".now h3"),Mt=d(".now p"),re=d(".look input"),Ft=dt[0],vt=[0,0,0,0,0];y.forEach(t=>{vt[t.how]++});d("[data-n]").textContent=y.length.toLocaleString("en-US");d("[data-how]").textContent=`On this page ${vt[4]} open in full, ${vt[2].toLocaleString("en-US")} as text, and ${vt[3]} partly or as a list of what is inside. The other ${vt[1].toLocaleString("en-US")} show their type, words and bytes.`;var M="Downloads/",H="Downloads/North Head/",A="Documents/Viewer test files/",It="Documents/",$t={glb:M+"lighthouse.glb",stl:M+"hull.stl",obj:M+"nautilus.obj",ply:A+"tri.ply",gcode:H+"bell.gcode",step:A+"assembly.step",dxf:M+"cottage.dxf",mp4:M+"beam at dusk.mp4",webm:"Downloads/Harbour trip/swell.webm",gif:M+"beam.gif",jpg:M+"IMG_4021.jpg",webp:A+"photo.webp",svg:"Downloads/Harbour trip/compass.svg",psd:M+"poster.psd",tif:H+"poster proof.tif",dng:A+"shot.dng",mp3:M+"foghorn.mp3",wav:"Downloads/Harbour trip/bell-buoy.wav",opus:A+"tone.opus",pdf:M+"ferry-timetable.pdf",docx:H+"survey.docx",xlsx:H+"stores.xlsx",pptx:H+"school talk.pptx",ods:A+"book.ods",epub:It+"The Tide Book.epub",md:M+"Field notes.md",csv:M+"tide-tables.csv",json:M+"lights.json",yaml:A+"config.yaml",toml:A+"config.toml",txt:"Downloads/Harbour trip/packing.txt",srt:H+"beam at dusk.srt",ics:H+"low water walk.ics",gpx:H+"coast path.gpx",kml:A+"places.kml",geojson:A+"shapes.geojson",vcf:A+"people.vcf",eml:A+"message.eml",ipynb:A+"analysis.ipynb",py:H+"flash.py",kt:It+"Fylz source/FormatSniffer.kt",xml:It+"Fylz source/AndroidManifest.xml",html:A+"page.html",sqlite:M+"lights.sqlite","7z":M+"north head charts.7z",zip:M+"logbook.zip",tar:It+"old-phone.tar",gz:A+"sample.txt.gz","tar.gz":H+"lamp software.tar.gz","tar.xz":A+"sample.tar.xz","tar.bz2":A+"sample.tar.bz2",jar:A+"lib.jar",woff2:H+"Archivo.woff2",otf:A+"test.otf",bin:M+"buoy-17.bin"},kn=t=>/^(docx?|docm|xls[xm]|pp[ts]x|od[tspg])$/.test(t.ext)?"Opens as its words, sheets or slides.":/^(step|stp|iges|igs)$/.test(t.ext)?"Opens as its text here.":t.ext==="dwg"?"Shows the preview picture saved inside it.":/^(hei[cf])$/.test(t.ext)?"Opens where the browser or phone can decode it.":t.g===1?"Opens as the camera\u2019s own preview.":"Opens as a list of what is inside, and each of those opens too.",xn=t=>{if(!t)return"";let[,e,n]=/^(?:(\d+)@)?(.*)$/.exec(t),o=n.match(/../g),a=o.map(l=>l===".."?"":String.fromCharCode(parseInt(l,16))).join(""),i=/^[\x21-\x7e]{3,}/.exec(a);return`${e?`At byte ${e} it says`:"Starts with"} ${o.slice(0,8).join(" ").replace(/\.\./g,"\xB7\xB7").toUpperCase()}${i?`, which reads \u201C${i[0].slice(0,12)}\u201D`:""}. `};function ie(t){if(Mt.replaceChildren(),!t){oe.textContent=Ft.name,Mt.textContent=`${(Ft.to-Ft.from).toLocaleString("en-US")} extensions. Tap any page to pull it out.`;return}if(oe.textContent="."+t.ext,Mt.append(`${t.label}. ${xn(t.sig)}${t.how===4?"Opens in full.":t.how===3?kn(t):t.how===2?"Opens as text.":"Shows its type, the words inside and the bytes."}`),$t[t.ext]){let e=document.createElement("button");e.type="button",e.textContent="Open one",e.onclick=()=>{me({sample:1,ext:t.ext,text:`${$t[t.ext].split("/").pop()}, a sample. ${t.label}.`}),Ot({open:$t[t.ext],play:1,spin:1})},Mt.append(e)}}var he=0,v=Ee($e,{onpick:t=>{he=v?xt(ft):0,ie(t)},ongroup:t=>{Ft=t,v.picked||ie(null)}});function Ye(){let t=ft.getBoundingClientRect(),e=t.top<innerHeight&&t.bottom>0;if(v.show(e&&!document.hidden),!e)return;let n=xt(ft);v.turn(n),v.picked&&Math.abs(n-he)*v.rows>3.2&&performance.now()>_e&&v.pick(null)}var _e=0,tn=t=>{_e=performance.now()+700;let e=v.where(t);scrollTo({top:ft.offsetTop+d(".wall").offsetTop+e*(ft.offsetHeight-innerHeight),behavior:"auto"}),he=e,v.pick(t)},yn=t=>{let e=t.toLowerCase().trim();if(!e)return null;for(let n=e;n.includes(".");)if(n=n.slice(n.indexOf(".")+1),Dt.has(n))return Dt.get(n);return e=e.replace(/^\./,""),Dt.get(e)||y.find(n=>n.ext.startsWith(e))||y.find(n=>n.label.toLowerCase().includes(e))||null};re.oninput=()=>{let t=re.value.trim(),e=yn(t);e?tn(e):t?(v.pick(null),oe.textContent="."+t.replace(/^\./,""),Mt.textContent="Not on the list. Drop one on this page anyway, and you will still see its words and its bytes."):v.pick(null)};d(".look").onsubmit=t=>{t.preventDefault(),re.blur()};$e.addEventListener("keydown",t=>{let e={ArrowLeft:-1,ArrowRight:1,ArrowUp:-v.cols,ArrowDown:v.cols}[t.key];if(!e)return;t.preventDefault();let n=v.picked?v.picked.i:Math.round(xt(ft)*(v.rows-1))*v.cols;tn(y[h(n+e,0,y.length-1)])});ie(null);var An={sniff:["holiday.txt was a photograph","These lines hold a file\u2019s first bytes against a list of signatures. When one matches, the name gets no say."],search:["You asked for the big ones","Type size:>10mb in the app and this is where it turns into a limit."],rename:["Six names changed together","It takes two passes, so files can even swap names. If one fails, Fylz sets about putting the old names back, and says so if any will not go."],bin:["Something went in the bin","The journal hears about it here, a few lines before the file moves."],allow:["What it may touch","All five permissions. The internet is for network drives and an AI service, if you connect your own. No analytics library is in the build."]},Mn={sniff:["#1D3156","#F8EFE2","#F3C969"],search:["#2F5FBC","#F8EFE2","#FFE09A"],rename:["#F8EFE2","#1D3156","#2455B8"],bin:["#16233F","#F8EFE2","#F3C969"],allow:["#2F5FBC","#F8EFE2","#FFE09A"]},vn=/\b(export|function|const|for|of|if|return|let|null|true|false|val|var|else|check|require|in)\b/g,Fe=t=>t.replace(/[&<>]/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[e]),Pn=t=>/^\s*(\/\*|\*|\/\/|<!--)|-->\s*$/.test(t)?`<i>${Fe(t)}</i>`:Fe(t).replace(/"(?:\\.|[^"\\])*"/g,e=>`<b>${e}</b>`).split(/(<b>.*?<\/b>)/).map(e=>e.startsWith("<b>")?e:e.replace(vn,"<em>$1</em>")).join(""),wn=d(".files");De.forEach((t,e)=>{let[n,o,a]=Mn[t.k],[i,l]=An[t.k],c=document.createElement("article"),u=t.path.split("/").pop(),m=t.lines.filter(C=>C[0]),D=sn+t.path+"#L"+m[m.length>3?2:0][0];c.className="sheet",c.style.cssText=`--pl:${n};--ink:${o};--str:${a};--n:${e}`,c.innerHTML=`<a class="path" href="${D}">${u}</a><div class="in"><div><h4>${i}</h4><p>${l}</p><a class="txt" href="${D}">See it on GitHub</a></div><pre class="code" tabindex="0" aria-label="${u}">${t.lines.map(([C,Z])=>C?`<span data-n="${C}">${Pn(Z)||" "}</span>`:'<span class="gap"></span>').join("")}</pre></div>`,wn.append(c)});self!==top&&X("a[href^=http]").forEach(t=>{t.target="_blank",t.rel="noopener"});function Cn(){let t=h(innerWidth*.05,26,96),e=X(".sheet"),n=e.map(a=>d(".path",a)),o=n.reduce((a,i)=>a+i.offsetWidth+36,t)<innerWidth-20;e.forEach((a,i)=>{n[i].style.left=t+"px",o&&(t+=n[i].offsetWidth+36),a.style.top=Math.min(We()?62:64,innerHeight-a.offsetHeight)+"px"})}d("[data-lines]").textContent="47,797 lines";d("[data-copy]").onclick=async t=>{let e=t.currentTarget,n=d(".cmd code");try{await navigator.clipboard.writeText(n.textContent),e.textContent="Copied"}catch{let a=document.createRange();a.selectNodeContents(n);let i=getSelection();i.removeAllRanges(),i.addRange(a),e.textContent="Selected"}setTimeout(()=>{e.textContent="Copy"},1600)};var lt=d(".bar"),Oe=[[d(".next"),"#1D3156","#F8EFE2"],[d(".ask"),"#1D3156","#F8EFE2"],[d(".foss"),"#1D3156","#F3C969",1],[d(".wall"),"#F8EFE2","#16233F"],[ot,"#1D3156","#F8EFE2"],[mt,"#F8EFE2","#2F5FBC"]],Ge=null;function En(){let t=Oe.find(([n])=>n.getBoundingClientRect().top<=34)||Oe[5],e=t[1]+t[2];e!==Ge&&(Ge=e,lt.style.setProperty("--bk",t[1]),lt.style.setProperty("--bg",t[2]),lt.style.setProperty("--a",t[3]?"#1D3156":""),lt.style.setProperty("--on-a",t[3]?"#F8EFE2":""),t[3]||(lt.style.removeProperty("--a"),lt.style.removeProperty("--on-a")))}var en=()=>{let t=w.findIndex(e=>"#"+e.id===location.hash);t>0&&le(t)},Vt=()=>{ln(),pe(),Sn(),Cn(),Xe()};addEventListener("scroll",Xe,{passive:!0});addEventListener("resize",Vt);document.addEventListener("visibilitychange",Ye);addEventListener("hashchange",en);Vt();Bt();en();document.fonts&&document.fonts.ready&&document.fonts.ready.then(Vt);addEventListener("load",Vt);})();
