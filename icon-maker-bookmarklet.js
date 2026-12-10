/* ICON MAKER: user-initiated page capture; no external AI or proxy. */
(function(root){
"use strict";
function capture(target){
try{
 let text=String(window.getSelection()||"").trim(),mode="選択した本文";
 if(!text){
  mode="商品ページの本文（要確認）";
  const products=[],chunks=[];
  function walk(o){if(!o||typeof o!=="object")return;if(Array.isArray(o)){o.forEach(walk);return;}if([o["@type"]].flat().includes("Product"))products.push(o);if(o["@graph"])walk(o["@graph"]);}
  for(const s of document.querySelectorAll('script[type="application/ld+json"]')){try{walk(JSON.parse(s.textContent));}catch(e){}}
  if(products.length>1){alert("複数商品が検出されました。対象商品の説明文だけを選択して再実行してください。");return;}
  if(products.length===1){const p=products[0];if(typeof p.description==="string")chunks.push(p.description.replace(/<[^>]+>/g," "));if(Array.isArray(p.additionalProperty))for(const v of p.additionalProperty){if(v&&typeof v==="object"&&typeof v.value!=="object")chunks.push(String(v.name||"")+"："+String(v.value||""));}}
  function add(n){if(n.closest("nav,header,footer,aside,form,[class*=review],[id*=review],[class*=recommend],[id*=recommend]"))return;const t=(n.innerText||"").trim();if(t&&!chunks.includes(t))chunks.push(t);}
  document.querySelectorAll('[itemprop="description"],#itemDescription,#item-description,#productDescription,#product-description,#productDetails_feature_div,#feature-bullets,#product-details,.item_desc,.item-description,.product-description,.product__description').forEach(add);
  if(!chunks.length){const main=document.querySelector("main,article,[role=main]");if(main)main.querySelectorAll("h1,h2,h3,p,li,dt,dd,td").forEach(add);}
  text=chunks.join("\n").trim();
  if(!text){alert("商品本文を特定できません。商品説明の文字を選択してから、もう一度ICON MAKERを押してください。");return;}
 }
 const max=18000,limited=text.length>max;
 if(!confirm("表示中のページから"+mode+"をICON MAKERに渡します。\n"+(limited?"先頭18,000文字のみ使用します。\n":"")+"公開情報または共有可能な商品説明であることを確認してください。"))return;
 const u=new URL(location.href);u.hash="";u.search="";u.username="";u.password="";
 if(!["https:","http:"].includes(u.protocol))throw Error("Webページのみ対応");
 const payload={text:text.slice(0,max),title:String(document.title||"").slice(0,200),url:u.href,mode,limited};
 window.open(target+"#capture="+encodeURIComponent(JSON.stringify(payload)),"_blank","noopener,noreferrer");
}catch(e){alert("ICON MAKERへの取り込みに失敗しました。説明文を選択して再試行してください。");}
}
root.ICON_BOOKMARKLET=function(target){const u=new URL(target);if(u.protocol!=="https:")throw Error("HTTPS required");u.search="";u.hash="";return "javascript:("+capture.toString()+")("+JSON.stringify(u.href)+")";};
root.ICON_CAPTURE_PARSE=function(hash){
 if(typeof hash!=="string"||!hash.startsWith("#capture="))return null;
 if(hash.length>220000)throw Error("取り込みデータが長すぎます");
 const p=JSON.parse(decodeURIComponent(hash.slice(9)));
 if(!p||typeof p.text!=="string"||!p.text.trim()||p.text.length>18000||typeof p.url!=="string")throw Error("不正な取り込みデータ");
 const u=new URL(p.url);if(!["http:","https:"].includes(u.protocol)||u.username||u.password)throw Error("不正なURL");
 return {text:p.text,url:u.href,title:typeof p.title==="string"?p.title.slice(0,200):"",mode:p.mode==="選択した本文"?p.mode:"商品ページの本文（要確認）",limited:p.limited===true};
};
})(window);