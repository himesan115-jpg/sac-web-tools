/* ICON MAKER v0.2: browser-only, deterministic extraction. */
(function(root){
"use strict";
const categories=Object.keys(root.ICON_RULES.categories);
const rows=[
["USB充電式",0,10,"USB充電(?:式|対応|可能|が可能|できます)|USB(?:ケーブル|端子|ポート)で充電","power","充電方式"],
["USB給電",0,8,"USB給電|USB電源で動作","power","給電方式"],
["コードレス",0,9,"コードレス|ワイヤレスで使用","cordless","取り回し"],
["充電式",0,7,"充電式|充電して使える","power","充電方式"],
["タイマー付き",1,9,"タイマー(?:付き|機能|設定|搭載)|タイマーで","timer","運転時間の調節"],
["自動OFF",2,9,"自動(?:電源)?\\s*(?:OFF|オフ|停止)|自動で(?:電源が切れ|停止)","off","自動停止機能"],
["速乾",1,8,"速乾(?:性|設計|機能|タイプ)?|短時間で乾燥","fastdry","乾燥性能"],
["温風乾燥",1,7,"温風(?:乾燥|で乾燥|による乾燥|を送り)","warm","乾燥方式"],
["低温",2,8,"低温(?:設計|モード|風|乾燥|設定)|低温で","lowtemp","温度設定"],
["静音",3,10,"静音(?:設計|性|モード|仕様)?|低騒音","noise","動作音の特徴"],
["低振動",3,8,"低振動|振動を抑え","vibration","振動の特徴"],
["ソフト風量",3,8,"ソフト(?:風量|な風)|やさしい風量","air","風量の特徴"],
["軽量",2,9,"軽量(?:設計|タイプ|ボディ)?|軽い本体","weight","扱いやすさ"],
["簡単操作",2,7,"簡単操作|操作(?:が|は)簡単|ワンタッチ操作","operation","操作の手軽さ"],
["簡単設置",2,7,"簡単設置|設置(?:が|は)簡単|簡単に設置","setup","設置の手軽さ"],
["吊り下げ式",2,9,"吊り下げ式|吊り下げタイプ|吊り下げて使用|ハンガー式","hang","設置方式"],
["丸洗いOK",4,9,"(?:本体|全体|商品)(?:は|を|の)?\\s*丸洗い(?:OK|可能|対応|できる)","wash","洗浄範囲"],
["刃水洗いOK",4,9,"(?:刃|刃先|ブレード)(?:のみ|だけ|は|を|の)?\\s*水洗い(?:OK|可能|対応|できる)","wash","刃の洗浄"],
["本体水洗いOK",4,9,"本体(?:は|を|の)?\\s*水洗い(?:OK|可能|対応|できる)","wash","本体の洗浄"],
["水洗いOK",4,7,"水洗い(?:OK|可能|対応|できる)","wash","洗浄方法（対象範囲要確認）"],
["拭き取りOK",4,7,"拭き取り(?:可能|OK)|拭くだけでお手入れ","wipe","お手入れ方法"],
["ペットOK",5,8,"ペット(?:にも使用可能|にも使える|用にも対応|対応|OK)","pet","使用対象"],
["親子兼用",5,8,"親子兼用|親子で使える","family","使用対象"],
["コンパクト収納",6,10,"コンパクト(?:に)?収納|収納時(?:は|も)?コンパクト","storage","収納時の特徴"],
["折りたたみ",6,9,"折りたたみ(?:式|可能|収納|できる)|折り畳み(?:式|可能)","fold","収納構造"],
["省スペース",7,7,"省スペース|場所を取らない","storage","設置・収納のメリット"],
["花粉対策",7,7,"花粉対策|花粉の季節(?:に|にも)","pollen","季節の利用メリット"],
["梅雨対策",7,6,"梅雨対策|梅雨時(?:に|にも)","rain","季節の利用メリット"],
["時短",7,6,"時短(?:になる|できる|家事|調理|効果)|時間短縮","time","利用メリット"],
["耐熱設計",1,8,"耐熱設計|耐熱仕様","heat","耐熱性能"],
["滑り止め",1,9,"滑り止め(?:付き|加工|機能)|すべり止め(?:付き|加工)","grip","滑り止め機能"],
["防水",1,8,"防水(?:仕様|設計|加工|機能)|IPX[4-8]","waterproof","防水仕様（等級・範囲要確認）"],
["撥水",1,8,"撥水(?:加工|仕様|機能)","repel","表面の撥水加工"],
["日本製",2,8,"日本製|国内製造","origin","製造地"],
["自社施工",2,9,"自社施工|自社の職人が施工","service","施工体制"],
["無料見積り",7,7,"無料見積(?:も)?り|見積(?:も)?り(?:は|が)?無料","estimate","見積りの条件"],
["法人対応",5,8,"法人対応|法人(?:のお客様|様)?にも対応","corporate","利用対象"],
["年間管理",1,8,"年間管理|年間メンテナンス","annual","サービス内容"],
["庭木剪定",1,8,"庭木の剪定|庭木剪定","prune","サービス内容"]
];
const numeric=[
[1,10,/(最大\s*\d{1,3}\s*(?:着|枚|個))\s*(?:まで)?\s*(?:の衣類を)?(?:まとめて)?(?:乾燥|乾か)/i,m=>m[1].replace(/\s/g,"")+"乾燥","capacity","乾燥容量の明示"],
[1,10,/(\d{1,2})\s*段階\s*(?:の)?\s*(?:調節|調整|切替|切り替え)/i,m=>m[1]+"段階調節","levels","調節段階数"],
[1,7,/((?:約\s*)?\d{2,3}\s*(?:℃|°C))\s*(?:の)?\s*温風/i,m=>m[1].replace(/\s/g,"").replace("°C","℃")+"温風","warm","温風温度の明示"],
[3,7,/(?:動作音|運転音|騒音(?:値)?)\s*[:：]?\s*((?:約\s*)?\d{1,3}(?:\.\d+)?\s*dB)/i,m=>m[1].replace(/\s/g,""),"noise","動作音の数値"],
[2,7,/(?:本体重量|本体質量|重量|質量)\s*[:：]?\s*((?:約\s*)?\d+(?:\.\d+)?\s*(?:kg|g))(?![a-z])/i,m=>m[1].replace(/\s/g,""),"weight","重量の明示"]
];
function extract(sources, opts={}){
 const seen=new Map(), warnings=["辞書・パターンによる抽出です。掲載文の正確性、対象型番、比較優位、洗浄範囲などは自動検証できません。"];
 const custom=String(opts.custom||"").split(/\n/).map(l=>l.split(/[｜|]/).map(x=>x.trim())).filter(a=>a.length===3&&a[0]&&a[1]&&categories.includes(a[2]));
 const focus=String(opts.focus||"").trim();
 function put(text,category,score,group,reason,evidence,url){
  const bonus=focus&&(text.includes(focus)||focus.includes(text)||category.includes(focus))?4:0;
  const item={text,category,reason:reason+"（記載から抽出）",evidence,url,score:score+bonus,group};
  if(!seen.has(text)||seen.get(text).score<item.score)seen.set(text,item);
 }
 for(const src of sources){
  const parts=String(src.text||"").normalize("NFKC").split(/[\n。！？；;]+/).map(s=>s.trim()).filter(Boolean);
  let review=false;
  for(const part of parts){
   if(/^(?:商品レビュー|お客様の声|口コミ|レビュー一覧)/.test(part)){review=true;continue;}
   if(/^(?:商品仕様|製品仕様|商品説明|スペック|製品情報)/.test(part))review=false;
   if(review||/レビュー|口コミ|購入者の感想/.test(part))continue;
   if(/非対応|未対応|不可|できな[いか]|できません|ではない|ではありません|対象外|使用禁止|別売|付属しません|保証し|未確認|対応予定|オプション|場合がある|とは限|ありません|のみ対応していません/.test(part))continue;
   for(const [text,cat,score,pattern,group,reason] of rows){
    const m=part.match(new RegExp(pattern,"i"));if(!m)continue;
    if(text==="水洗いOK"&&/(?:刃|刃先|ブレード|本体|一部|カバー|フィルター|アタッチメント)/.test(part))continue;
    if(text==="水洗いOK")continue; // without scope do not generalize
    put(text,categories[cat],score,group,reason,part.slice(0,240),src.url||"");
   }
   for(const [cat,score,re,format,group,reason] of numeric){const m=part.match(re);if(m)put(format(m),categories[cat],score,group,reason,part.slice(0,240),src.url||"");}
   for(const [keyword,text,cat] of custom){if(part.includes(keyword))put(text,cat,8,"custom:"+text,"登録辞書の一致",part.slice(0,240),src.url||"");}
  }
 }
 const all=[...seen.values()].sort((a,b)=>b.score-a.score), groups=new Set(), recommended=[], alternatives=[];
 for(const i of all){const {group,score,...item}=i;if(recommended.length<5&&!groups.has(group)){recommended.push(item);groups.add(group);}else alternatives.push(item);}
 if(recommended.length<5)warnings.push("根拠のある登録語が5件未満です。無理に補いません。商品説明を追加するか、手動で選定してください。");
 if(sources.length>1)warnings.push("複数の資料が同じ商品・型番か、採用前に確認してください。");
 return {product:opts.product||"商品・サービスの抽出結果",recommended,alternatives,warnings};
}
root.ICON_EXTRACT=extract;
})(window);
