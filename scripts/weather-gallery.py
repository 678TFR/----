from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
folder=Path(__file__).resolve().parents[1]/'reports/rendering'
weather={'clear':'晴天','overcast':'阴天','rain':'烟雨','clearing':'雨后初晴','mist':'晨雾','dusk':'黄昏','night':'夜间'}
views={'gate':'正门','court':'前天井','hall':'享堂','carving':'荷花木雕','paving':'水街石板路'}
font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',15)
out=Image.new('RGB',(7*200,5*146+32),'#e9e6df')
draw=ImageDraw.Draw(out)
rows=[]
for i,title in enumerate(weather.values()):draw.text((i*200+5,4),title,font=font,fill='#38392f')
for j,(view,name) in enumerate(views.items()):
    figures=[]
    for i,(preset,label) in enumerate(weather.items()):
        file=view+'-'+preset+'.png'
        image=Image.open(folder/file).convert('RGB')
        out.paste(image.resize((200,126)),(i*200,32+j*146))
        draw.text((i*200+5,158+j*146),name,font=font,fill='#38392f')
        figures.append(f'<figure><a href="{file}"><img src="{file}" alt="{name} · {label}"></a><figcaption>{label}</figcaption></figure>')
    rows.append(f'<section><h2>{name}</h2><div>{"".join(figures)}</div></section>')
out.save(folder/'comparison.jpg',quality=92)
(folder/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>龙川胡氏宗祠 · 天气对照</title><style>body{background:#efede5;color:#343c32;font:16px system-ui;margin:3vw}section div{display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:8px}figure{margin:0}img{width:100%}figcaption{font-size:.85rem}h2{font:600 1.15rem serif}section{margin:2rem 0}</style><h1>龙川胡氏宗祠 · 天气对照</h1><p>五组固定机位，2026 年 9 月 15 日，北京时间。点图查看原尺寸。</p>'+''.join(rows)+'</html>',encoding='utf8')