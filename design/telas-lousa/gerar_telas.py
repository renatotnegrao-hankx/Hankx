import json
G={'coral':('#ff9a8b','#ff5d73'),'orange':('#ffc07a','#ff8a3d'),'yellow':('#ffe58a','#ffc83d'),'mint':('#8bf0c0','#3fd08f'),'sky':('#8ad8ff','#4aa8ff'),'lilac':('#cdbcff','#9a82ff'),'pink':('#ffa6d3','#ff6fb1'),'chalk':('#f6f2e8','#cfc8b8')}
P={
'home':'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
'cal':'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
'list':'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
'pie':'<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
'gear':'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
'card':'<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6 15h4"/>',
'bolt':'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
'car':'<path d="M5 16l1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16"/><rect x="3" y="16" width="18" height="4" rx="1.5"/>',
'tag':'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
'plus':'<path d="M12 5v14M5 12h14"/>',
'l':'<path d="M15 5l-7 7 7 7"/>','r':'<path d="M9 5l7 7-7 7"/>',
'up':'<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
'down':'<path d="M3 7l6 6 4-4 8 9"/><path d="M15 18h6v-6"/>',
'bank':'<path d="M3 10l9-6 9 6"/><path d="M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',
'flag':'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
'bars':'<path d="M5 20V10M12 20V4M19 20v-7"/>',
'sort':'<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>'}
def svg(n,s=16,c='#1d2224',w=2.2): return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{P[n]}</svg>'
def tile(n,g,s=30,r=10,ic=16):
    a,b=G[g]; return f'<div style="width:{s}px;height:{s}px;border-radius:{r}px;background:linear-gradient(135deg,{a},{b});display:flex;align-items:center;justify-content:center;flex:none;box-shadow:0 2px 0 rgba(0,0,0,.28)">{svg(n,ic)}</div>'
DASH='1.5px dashed rgba(242,238,227,.3)'
def card(inner,pad=12,extra=''): return f'<div style="border:{DASH};border-radius:16px;background:rgba(255,255,255,.04);padding:{pad}px;{extra}">{inner}</div>'
BTN='font-family:inherit;border:0;cursor:pointer;'
def seg(opts,act,fs=12):
    o=''
    for i,t in enumerate(opts):
        st='background:#f2eee3;color:#22282a;' if i==act else 'background:transparent;color:#f2eee3;'
        o+=f'<button type="button" style="{BTN}flex:1;height:26px;border-radius:9px;font-size:{fs}px;{st}">{t}</button>'
    return f'<div style="display:flex;gap:2px;padding:2px;border:1.5px dashed rgba(242,238,227,.4);border-radius:12px">{o}</div>'
def chips():
    return ('<div style="display:flex;gap:8px;align-items:center">'
     f'<button type="button" style="{BTN}height:30px;padding:0 14px;border-radius:12px;background:transparent;color:#f2eee3;font-size:12px;border:1.5px dashed rgba(242,238,227,.4)">Todas</button>'
     f'<button type="button" style="{BTN}height:30px;padding:0 12px 0 5px;border-radius:12px;background:#f2eee3;color:#22282a;font-size:12px;display:flex;align-items:center;gap:7px">{tile("bank","orange",22,8,13)}Itaú</button></div>')
def head(t,ic,g):
    return (f'<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px dashed rgba(242,238,227,.3);padding-bottom:6px"><h1 style="margin:0;font-size:22px;font-weight:400;letter-spacing:.3px">{t}</h1>{tile(ic,g,30,10,16)}</div>')
def nav(t,sub):
    return card(f'<div style="display:flex;align-items:center;justify-content:space-between"><button type="button" aria-label="Anterior" style="{BTN}background:transparent;width:28px;height:28px;display:flex;align-items:center;justify-content:center">{svg("l",18,"#f2eee3")}</button><div style="text-align:center;line-height:1.15"><div style="font-size:14px">{t}</div><div style="font-size:11px;color:#ffe58a">{sub}</div></div><button type="button" aria-label="Próximo" style="{BTN}background:transparent;width:28px;height:28px;display:flex;align-items:center;justify-content:center">{svg("r",18,"#f2eee3")}</button></div>',6)
def tabbar(act):
    T=[('Início','home','sky'),('Calendário','cal','yellow'),('Transações','list','mint'),('Gráficos','pie','pink'),('Ajustes','gear','lilac')]
    o=''
    for i,(l,ic,g) in enumerate(T):
        if i==act:
            a,b=G[g]; icon=f'<div style="width:34px;height:26px;border-radius:10px;background:linear-gradient(135deg,{a},{b});display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 rgba(0,0,0,.3)">{svg(ic,17)}</div>'; col='#f2eee3'
        else:
            icon=f'<div style="height:26px;display:flex;align-items:center">{svg(ic,18,"rgba(242,238,227,.6)",1.9)}</div>'; col='rgba(242,238,227,.62)'
        o+=f'<button type="button" style="{BTN}flex:1;background:transparent;display:flex;flex-direction:column;align-items:center;gap:1px;color:{col};font-size:10.5px">{icon}{l}</button>'
    return f'<nav style="position:absolute;left:18px;right:18px;bottom:18px;height:56px;border:1.5px dashed rgba(242,238,227,.4);border-radius:20px;background:#1b2022;display:flex;align-items:center;padding:0 4px">{o}</nav>'
ROOT=("width:390px;height:844px;box-sizing:border-box;position:relative;overflow:hidden;background-color:#22282a;"
"background-image:radial-gradient(ellipse at 18% 8%,rgba(255,255,255,.07),transparent 45%),radial-gradient(ellipse at 85% 62%,rgba(255,255,255,.05),transparent 50%),repeating-linear-gradient(118deg,rgba(255,255,255,.014) 0 2px,transparent 2px 9px);"
"font-family:'Patrick Hand',system-ui,sans-serif;color:#f2eee3;font-size:13px;box-shadow:inset 0 0 0 7px #7b5a3c,inset 0 0 0 9px rgba(0,0,0,.25)")
FILTER='<defs><filter id="chalk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2"/></filter></defs>'
def page(title,body,act,logic='return {};',extra=''):
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap" rel="stylesheet">
<style>body{{margin:0}}</style>
</helmet>
<div style="{ROOT}">
<div style="position:absolute;inset:0;padding:26px 20px 0;display:flex;flex-direction:column;gap:10px">
{body}
</div>
{tabbar(act)}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>
class Component extends DCLogic {{
renderVals() {{
{logic}
}}
}}
</script>
</body>
</html>'''
def money(label,val,col,ic,g):
    return card(f'<div style="display:flex;align-items:center;gap:6px;color:rgba(242,238,227,.7);font-size:11px">{tile(ic,g,18,6,11)}{label}</div><div style="font-size:14px;color:{col};margin-top:5px;white-space:nowrap">{val}</div>',9,'flex:1;min-width:0')

# ---- 1 Calendário
cal_logic='''const S={18:'1.320',19:'1.320',30:'1.569',31:'1.569'};for(let d=20;d<=29;d++)S[d]='1.082';
const R=[18,30],D=[18,20,30];const cells=[];
for(let i=0;i<35;i++){const d=i-1;const ok=d>=1&&d<=31;
cells.push({d:ok?String(d):'',saldo:ok&&S[d]?S[d]:'',rec:ok&&R.includes(d),des:ok&&D.includes(d),
numStyle:d===18?'width:22px;height:22px;line-height:21px;border:1.5px dashed #ffe58a;border-radius:50%;color:#ffe58a;':'line-height:22px;'});}
return {cells,wk:['D','S','T','Q','Q','S','S'].map((w,i)=>({w}))};'''
def trow(name,sub,val,ic,g):
    return card(f'<div style="display:flex;align-items:center;gap:10px">{tile(ic,g,32,11,17)}<div style="flex:1;min-width:0;line-height:1.2"><div style="font-size:14px">{name}</div><div style="font-size:11px;color:rgba(242,238,227,.62)">{sub}</div></div><div style="font-size:14px;color:#ff8a80">{val}</div></div>',8,'')
cal=(head('Calendário','plus','mint')+nav('Dezembro de 2026','Hoje')+chips()+
 '<div style="display:flex;gap:8px">'+'<div style="flex:1.15">'+seg(['Todos','Receita','Despesa'],0,11)+'</div><div style="flex:1">'+seg(['Fluxo','Saldo'],1,11)+'</div></div>'+
 card('<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));text-align:center;color:rgba(242,238,227,.62);font-size:11px;padding-bottom:4px"><sc-for list="{{wk}}" as="x" hint-placeholder-count="7"><div>{{x.w}}</div></sc-for></div>'
  '<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr))"><sc-for list="{{cells}}" as="c" hint-placeholder-count="35"><div style="height:48px;box-sizing:border-box;border-top:1.5px dashed rgba(242,238,227,.12);display:flex;flex-direction:column;align-items:center;padding-top:2px"><div style="font-size:13px;text-align:center;{{c.numStyle}}">{{c.d}}</div><div style="font-size:9.5px;color:#8bf0c0;line-height:11px">{{c.saldo}}</div><div style="display:flex;gap:3px;margin-top:2px;height:5px"><sc-if value="{{c.rec}}" hint-placeholder-val="{{ false }}"><div style="width:5px;height:5px;border-radius:50%;background:#3fd08f"></div></sc-if><sc-if value="{{c.des}}" hint-placeholder-val="{{ false }}"><div style="width:5px;height:5px;border-radius:50%;background:#ff8a3d"></div></sc-if></div></div></sc-for></div>',8)+
 '<div style="display:flex;gap:8px">'+money('Receitas','R$ 836,98','#8bf0c0','up','mint')+money('Despesas','R$ 2.926,76','#ff8a80','down','coral')+money('Saldo final','-R$ 2.089,78','#ffc07a','flag','yellow')+'</div>'+
 '<div style="display:flex;justify-content:space-between;align-items:center;font-size:14px"><span>Transações do mês (5)</span><span style="display:flex;align-items:center;gap:5px;color:rgba(242,238,227,.62);font-size:11px">'+svg('sort',14,'rgba(242,238,227,.62)',2)+'Data</span></div>'+
 '<div style="font-size:11px;color:rgba(242,238,227,.62);margin-bottom:-4px">Sexta-feira, 18 de dez</div>'+trow('KidsBill','Itaú · Outros','R$ 1.300,00','tag','coral')+trow('Cartão de crédito','Itaú · Cartão','R$ 1.038,76','card','yellow'))

# ---- 2 Composição
bars=[('Inicial','#cfc8b8',18.7,81.3),('Receitas','#3fd08f',0.1,18.6),('KidsBill','#ff6f7d',0.1,28.9),('Cartão','#ffd24d',29.0,23.1),('Energia','#5ab8ff',52.1,7.8),('Seguro','#b79cff',59.9,5.3),('Final','#f2eee3',65.1,34.9)]
wf=''
for i,(l,c,y,h) in enumerate(bars):
    x=8+i*46; wf+=f'<rect x="{x}" y="{y+6}" width="34" height="{h}" rx="4" fill="{c}"/><text x="{x+17}" y="124" text-anchor="middle" font-size="10.5" fill="#b9b6ac" font-family="Patrick Hand">{l}</text>'
waterfall=f'<svg viewBox="0 0 326 130" width="100%" role="img" aria-label="Cascata do saldo: inicial 3.658,67, mais receitas, menos despesas, final 1.568,89" style="display:block">{FILTER}<g filter="url(#chalk)">{wf}</g></svg>'
def op(t): return f'<div style="font-size:15px;color:rgba(242,238,227,.55);flex:none">{t}</div>'
def eq(l,v,ic,g,col): return f'<div style="flex:1;min-width:0;border:{DASH};border-radius:14px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;gap:4px;background:rgba(255,255,255,.04)">{tile(ic,g,26,9,14)}<div style="font-size:10.5px;color:rgba(242,238,227,.65);white-space:nowrap">{l}</div><div style="font-size:12.5px;color:{col};white-space:nowrap">{v}</div></div>'
def leg(n,v,p,ic,g,c): return f'<div style="display:flex;align-items:center;gap:9px">{tile(ic,g,24,8,13)}<div style="flex:1;font-size:13px">{n}</div><div style="font-size:13px;color:{c}">{v}</div><div style="width:34px;text-align:right;font-size:12px;color:rgba(242,238,227,.62)">{p}</div></div>'
comp=(head('Composição do saldo','bars','sky')+
 '<div style="font-size:12px;color:rgba(242,238,227,.62);margin-top:-4px">Dezembro de 2026 · Itaú</div>'+
 card('<div style="display:flex;align-items:center;gap:12px">'+tile('flag','yellow',40,13,22)+'<div style="line-height:1.2"><div style="font-size:12px;color:rgba(242,238,227,.65)">Saldo no fim do mês</div><div style="font-size:28px;color:#ffe58a">R$ 1.568,89</div></div></div>',12)+
 '<div style="display:flex;align-items:center;gap:4px">'+eq('Saldo inicial','3.658,67','bank','chalk','#f2eee3')+op('+')+eq('Receitas','836,98','up','mint','#8bf0c0')+op('−')+eq('Despesas','2.926,76','down','coral','#ff8a80')+op('=')+eq('Saldo final','1.568,89','flag','yellow','#ffe58a')+'</div>'+
 card('<div style="font-size:14px;margin-bottom:6px">Como o saldo se forma</div>'+waterfall,12)+
 card('<div style="font-size:14px;margin-bottom:8px">Para onde foi o dinheiro</div><div style="display:flex;height:14px;border-radius:7px;overflow:hidden;gap:2px;margin-bottom:10px"><div style="width:44.4%;background:#ff6f7d"></div><div style="width:35.5%;background:#ffd24d"></div><div style="width:12%;background:#5ab8ff"></div><div style="width:8.1%;background:#b79cff"></div></div><div style="display:flex;flex-direction:column;gap:7px">'+leg('Outros (KidsBill)','R$ 1.300,00','44%','tag','coral','#ff8a80')+leg('Cartão de crédito','R$ 1.038,76','35%','card','yellow','#ffe58a')+leg('Energia elétrica','R$ 350,00','12%','bolt','sky','#8ad8ff')+leg('Transporte','R$ 238,00','8%','car','lilac','#cdbcff')+'</div>',12))

# ---- 3 Categorias
import math
C=2*math.pi*56
segs=[('#ff6f7d',1300),('#ffd24d',1038.76),('#5ab8ff',350),('#b79cff',238)]
tot=sum(v for _,v in segs);cum=0;arcs=''
for c,v in segs:
    ln=v/tot*C; arcs+=f'<circle cx="85" cy="85" r="56" fill="none" stroke="{c}" stroke-width="22" stroke-dasharray="{ln-3:.1f} {C-ln+3:.1f}" stroke-dashoffset="{-cum:.1f}" transform="rotate(-90 85 85)"/>'; cum+=ln
donut=f'<svg viewBox="0 0 170 170" width="170" height="170" role="img" aria-label="Despesas por categoria" style="display:block;margin:0 auto">{FILTER}<g filter="url(#chalk)">{arcs}</g><text x="85" y="76" text-anchor="middle" font-size="11" fill="#b9b6ac" font-family="Patrick Hand">Total de despesas</text><text x="85" y="98" text-anchor="middle" font-size="22" fill="#ff8a80" font-family="Patrick Hand">R$ 2.927</text><text x="85" y="114" text-anchor="middle" font-size="11" fill="#b9b6ac" font-family="Patrick Hand">4 categorias</text></svg>'
def crow(n,v,p,w,ic,g,c): return f'<div style="display:flex;align-items:center;gap:10px">{tile(ic,g,32,11,17)}<div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;font-size:13.5px"><span>{n} <span style="font-size:10.5px;color:rgba(242,238,227,.55)">· 1 lançamento</span></span><span>{v}</span></div><div style="display:flex;align-items:center;gap:8px;margin-top:4px"><div style="flex:1;height:8px;border-radius:4px;background:rgba(242,238,227,.1)"><div style="width:{w}%;height:8px;border-radius:4px;background:{c}"></div></div><span style="width:30px;text-align:right;font-size:11.5px;color:rgba(242,238,227,.65)">{p}</span></div></div></div>'
pills='<div style="display:flex;justify-content:center;gap:6px">'+''.join(f'<button type="button" style="{BTN}height:24px;padding:0 14px;border-radius:10px;font-size:12px;'+('background:#f2eee3;color:#22282a;' if t=='Mês' else 'background:transparent;color:rgba(242,238,227,.7);')+f'">{t}</button>' for t in ['Mês','Ano','Período'])+'</div>'
cat=(head('Gráficos','pie','pink')+chips()+seg(['Resumo','Projeção','Categ.','Ranking'],2)+seg(['Despesas','Receitas'],0,12)+pills+nav('Dezembro de 2026','Hoje')+
 card(donut+'<div style="height:1.5px;border-top:1.5px dashed rgba(242,238,227,.2);margin:6px 0 10px"></div><div style="display:flex;flex-direction:column;gap:10px">'+crow('Outros','R$ 1.300,00','44%',44.4,'tag','coral','#ff6f7d')+crow('Cartão de crédito','R$ 1.038,76','35%',35.5,'card','yellow','#ffd24d')+crow('Energia elétrica','R$ 350,00','12%',12,'bolt','sky','#5ab8ff')+crow('Transporte','R$ 238,00','8%',8.1,'car','lilac','#b79cff')+'</div>',12))

# ---- 4 Projeção
vals=[1569,1262,983,1347,2281,3318,4488,5700,7000,8300,9611,10908]
pts=[(10+i*28.2,120-v/11000*110) for i,v in enumerate(vals)]
line=' '.join(f'{x:.1f},{y:.1f}' for x,y in pts)
area=f'10,120 {line} {pts[-1][0]:.1f},120'
lab={0:'1,6k',2:'983',4:'2,3k',6:'4,5k',8:'7k',10:'9,6k',11:'10,9k'}
mon={0:'Dez',2:'Fev',4:'Abr',6:'Jun',8:'Ago',10:'Out',11:'Nov'}
dots=''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.6" fill="#22282a" stroke="#f2eee3" stroke-width="1.8"/>' for x,y in pts)
labs=''.join(f'<text x="{min(max(pts[i][0],14),316):.1f}" y="{pts[i][1]-9:.1f}" text-anchor="middle" font-size="11" fill="#ffe58a" font-family="Patrick Hand">{t}</text>' for i,t in lab.items())
mons=''.join(f'<text x="{pts[i][0]:.1f}" y="140" text-anchor="middle" font-size="10.5" fill="#b9b6ac" font-family="Patrick Hand">{t}</text>' for i,t in mon.items())
chart=f'<svg viewBox="0 0 330 148" width="100%" role="img" aria-label="Evolução do saldo de dezembro de 2026 a novembro de 2027, de 1,6 mil a 10,9 mil" style="display:block">{FILTER}<defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ab8ff" stop-opacity=".35"/><stop offset="1" stop-color="#5ab8ff" stop-opacity="0"/></linearGradient></defs><polygon points="{area}" fill="url(#ar)"/><g filter="url(#chalk)"><polyline points="{line}" fill="none" stroke="#5ab8ff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></g>{dots}{labs}{mons}</svg>'
def mrow(m,badge,res,fal,rc,dc,saldo,fc):
    b='<span style="font-size:10px;background:#ffe58a;color:#22282a;border-radius:8px;padding:1px 7px;margin-left:6px">atual</span>' if badge else ''
    return f'<div style="padding:7px 0;border-top:1.5px dashed rgba(242,238,227,.15)"><div style="display:flex;justify-content:space-between;font-size:13.5px"><span>{m}{b}</span><span style="color:{fc}">{fal}</span></div><div style="display:flex;align-items:center;gap:8px;margin-top:3px"><span style="width:54px;font-size:11px;color:rgba(242,238,227,.62)">Receitas</span><div style="flex:1;height:7px;border-radius:4px;background:rgba(242,238,227,.1)"><div style="width:{rc}%;height:7px;border-radius:4px;background:#3fd08f"></div></div><span style="width:62px;text-align:right;font-size:11.5px;color:#8bf0c0">R$ {res}</span></div><div style="display:flex;align-items:center;gap:8px;margin-top:2px"><span style="width:54px;font-size:11px;color:rgba(242,238,227,.62)">Despesas</span><div style="flex:1;height:7px;border-radius:4px;background:rgba(242,238,227,.1)"><div style="width:{dc}%;height:7px;border-radius:4px;background:#ff6f7d"></div></div><span style="width:62px;text-align:right;font-size:11.5px;color:#ff8a80">R$ {saldo}</span></div></div>'
proj=(head('Gráficos','pie','pink')+chips()+seg(['Resumo','Projeção','Categ.','Ranking'],1)+
 '<div style="display:flex;justify-content:center;gap:6px">'+''.join(f'<button type="button" style="{BTN}height:24px;padding:0 12px;border-radius:10px;font-size:12px;'+('background:#f2eee3;color:#22282a;' if t=='12 meses' else 'background:transparent;color:rgba(242,238,227,.7);')+f'">{t}</button>' for t in ['6 meses','12 meses','24 meses'])+'</div>'+
 '<div style="display:flex;gap:8px">'+money('Receitas','R$ 58.037','#8bf0c0','up','mint')+money('Despesas','R$ 50.788','#ff8a80','down','coral')+money('Saldo em Nov/27','R$ 10.908','#ffe58a','flag','yellow')+'</div>'+
 card('<div style="font-size:14px">Evolução do saldo</div><div style="font-size:11px;color:rgba(242,238,227,.6);margin-bottom:4px">saldo acumulado no fim de cada mês</div>'+chart,12)+
 card('<div style="font-size:14px;margin-bottom:2px">Receitas x despesas por mês</div>'+mrow('Dezembro 2026',True,'837','Falta R$ 2.090',16,52,'2.927','#ff8a80')+mrow('Janeiro 2027',False,'5.200','Falta R$ 307',100,100,'5.507','#ff8a80')+mrow('Fevereiro 2027',False,'5.200','Falta R$ 279',100,100,'5.479','#ff8a80'),12,'padding-bottom:4px'))

# ---- 5 Ranking
def rk(n,pos,name,val,p,w,ic,g,col):
    badge=(f'<div style="width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,#ffe58a,#ffc83d);color:#22282a;display:flex;align-items:center;justify-content:center;flex:none;font-size:12px">{pos}º</div>' if pos==1 else f'<div style="width:26px;height:26px;border-radius:50%;border:1.5px dashed rgba(242,238,227,.5);display:flex;align-items:center;justify-content:center;flex:none;font-size:12px;color:rgba(242,238,227,.75)">{pos}º</div>')
    return f'<div style="display:flex;align-items:center;gap:9px">{badge}{tile(ic,g,30,10,16)}<div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;font-size:13.5px"><span>{name}</span><span style="color:{col}">{val}</span></div><div style="display:flex;align-items:center;gap:8px;margin-top:4px"><div style="flex:1;height:8px;border-radius:4px;background:rgba(242,238,227,.1)"><div style="width:{w}%;height:8px;border-radius:4px;background:{col}"></div></div><span style="width:30px;text-align:right;font-size:11.5px;color:rgba(242,238,227,.65)">{p}</span></div></div></div>'
def rhead(t,v,col,ic,g): return f'<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">{tile(ic,g,34,12,18)}<div style="flex:1;font-size:15px">{t}</div><div style="font-size:17px;color:{col}">{v}</div></div>'
rank=(head('Gráficos','pie','pink')+chips()+seg(['Resumo','Projeção','Categ.','Ranking'],3)+pills+nav('Dezembro de 2026','Hoje')+
 card(rhead('Onde você mais gastou','R$ 2.927','#ff8a80','down','coral')+'<div style="display:flex;flex-direction:column;gap:12px">'+rk(0,1,'Outros','R$ 1.300,00','44%',44.4,'tag','coral','#ff6f7d')+rk(0,2,'Cartão de crédito','R$ 1.038,76','35%',35.5,'card','yellow','#ffd24d')+rk(0,3,'Energia elétrica','R$ 350,00','12%',12,'bolt','sky','#5ab8ff')+rk(0,4,'Transporte','R$ 238,00','8%',8.1,'car','lilac','#b79cff')+'</div>',14)+
 card(rhead('De onde veio o dinheiro','R$ 837','#8bf0c0','up','mint')+rk(0,1,'Salário','R$ 836,98','100%',100,'up','mint','#3fd08f'),14))
# ---- 6 Transações
def dl(t): return f'<div style="font-size:11.5px;color:rgba(242,238,227,.62);margin:2px 0 -4px">{t}</div>'
def trx(n,s,v,ic,g,col='#ff8a80'): return trow(n,s,v,ic,g).replace('color:#ff8a80',f'color:{col}')
fab=f'<button type="button" aria-label="Nova transação" style="{BTN}position:absolute;right:24px;bottom:88px;width:50px;height:50px;border-radius:18px;background:linear-gradient(135deg,#ffe58a,#ffc83d);display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(0,0,0,.35)">{svg("plus",24)}</button>'
trans=(head('Transações','list','mint')+chips()+seg(['Todos','Receita','Despesa'],0)+nav('Dezembro de 2026','Hoje')+
 '<div style="display:flex;height:26px;border-radius:13px;overflow:hidden;gap:2px;font-size:12px;color:#22282a"><div style="width:22%;background:#3fd08f;display:flex;align-items:center;justify-content:center">836,98</div><div style="flex:1;background:#ff6f7d;display:flex;align-items:center;justify-content:center">2.926,76</div></div>'+
 dl('Quarta-feira, 30 de dez')+trx('Energia elétrica','Itaú · Recorrente','R$ 350,00','bolt','sky')+trx('Salário','Itaú','R$ 836,98','up','mint','#8bf0c0')+
 dl('Domingo, 20 de dez')+trx('Seguro Ônix','Itaú · Recorrente','R$ 238,00','car','lilac')+
 dl('Sexta-feira, 18 de dez')+trx('KidsBill','Itaú · Outros','R$ 1.300,00','tag','coral')+trx('Cartão de crédito','Itaú · Cartão','R$ 1.038,76','card','yellow')+fab)

files={'Main':('Calendário',cal,1,cal_logic),'Composicao':('Composição do saldo',comp,1,'return {};'),'Categorias':('Gráficos categorias',cat,3,'return {};'),'Projecao':('Gráficos projeção',proj,3,'return {};'),'Ranking':('Gráficos ranking',rank,3,'return {};'),'Transacoes':('Transações',trans,2,'return {};')}
names=['Main','Transacoes','Composicao','Categorias','Projecao','Ranking']
for k in names:
    t,b,a,l=files[k]; open(f'/home/claude/hankx/project/{k}.dc.html','w').write(page(t,b,a,l))
boards={}
tt={'Main':'Calendário','Composicao':'Composição do saldo','Categorias':'Gráficos · categorias','Projecao':'Gráficos · projeção','Ranking':'Gráficos · ranking','Transacoes':'Transações'}
for i,k in enumerate(names): boards[k+'.dc.html']={'x':i*470,'y':0,'w':390,'h':844,'title':tt[k],'radius':28}
idx={'v':3,'createdOnFiles':{'v':1,'at':'2026-12-18T05:45:00Z'},'title':'Hankx - telas estilo lousa','launch':{'view':'canvas'},'pages':[],'boards':boards,'order':[k+'.dc.html' for k in names],
 'notes':{'t1':{'x':0,'y':-260,'text':'Hankx · telas estilo lousa','kind':'title1','maxW':2760}},'designSystems':[]}
json.dump(idx,open('/home/claude/hankx/project/canvas.json','w'),ensure_ascii=False,indent=1)
