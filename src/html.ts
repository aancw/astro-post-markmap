import type { MarkmapPost } from "./markdown.js";

const escapeHtml = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const escapeScriptString = (value: string) =>
  JSON.stringify(value).replaceAll("<", "\\u003c");

export function renderMindMapHtml(options: {
  post: MarkmapPost;
  markdown: string;
  articleUrl: string;
  filename?: string;
}): string {
  const { post, markdown, articleUrl } = options;
  const title = escapeHtml(post.title);
  const safeMarkdown = markdown.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

  return `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light"><title>${title} — Mind map</title>
  <style>
    *{box-sizing:border-box}html,body{width:100%;min-height:100%;margin:0}
    body{background:#fff;color:#202124;font:15px/1.5 system-ui,sans-serif}
    .toolbar{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.75rem 1rem;border-bottom:1px solid #ddd}
    .toolbar a,.toolbar button{color:inherit;font:inherit}.toolbar a{text-decoration:none}.toolbar a:hover{text-decoration:underline}
    .toolbar button{border:1px solid #888;border-radius:.5rem;background:transparent;padding:.45rem .7rem;cursor:pointer}
    .markmap{width:100%;height:calc(100vh - 3.5rem)}.markmap>svg{width:100%;height:100%}
  </style>
</head><body>
  <header class="toolbar"><a href="${escapeHtml(articleUrl)}">← Back to article</a><button type="button" id="download-svg" disabled>Download SVG</button></header>
  <div class="markmap" data-layout="two-sided" data-color-scheme="light" data-renderer="svg" data-toolbar><script type="text/markdown">${safeMarkdown}</script></div>
  <script type="module">
    import { configure, renderAll } from "https://cdn.jsdelivr.net/npm/@markmap/autoloader@1.1.2/+esm";
    import { createClassicTheme } from "https://cdn.jsdelivr.net/npm/@markmap/render@1.1.2/+esm";
    const theme=createClassicTheme();theme.font.family="Arial";theme.node.padding=[0,20,6,20];configure({options:{theme}});await renderAll();
    const button=document.getElementById("download-svg");let root=null;
    const findSvg=()=>{const host=document.querySelector("markmap-view");const svg=host?.shadowRoot?.querySelector("svg");if(svg){button.disabled=false;observer.disconnect();return svg}if(host?.shadowRoot&&root!==host.shadowRoot){root=host.shadowRoot;observer.observe(root,{childList:true,subtree:true})}return null};
    const observer=new MutationObserver(findSvg);observer.observe(document.body,{childList:true,subtree:true});findSvg();
    button.addEventListener("click",()=>{const source=findSvg();if(!source)return;const svg=source.cloneNode(true);const box=source.getBoundingClientRect();svg.setAttribute("xmlns","http://www.w3.org/2000/svg");svg.setAttribute("width",String(Math.ceil(box.width)));svg.setAttribute("height",String(Math.ceil(box.height)));svg.removeAttribute("style");
      const live=[source,...source.querySelectorAll("*")],copy=[svg,...svg.querySelectorAll("*")],props=["fill","stroke","stroke-width","stroke-linecap","stroke-linejoin","opacity","font-family","font-size","font-weight","font-style","text-anchor","dominant-baseline"];
      live.forEach((node,i)=>{const computed=getComputedStyle(node);copy[i].setAttribute("style",props.map(p=>p+":"+computed.getPropertyValue(p)).join(";"))});
      const bg=document.createElementNS("http://www.w3.org/2000/svg","rect");bg.setAttribute("width","100%");bg.setAttribute("height","100%");bg.setAttribute("fill","#fff");svg.insertBefore(bg,svg.firstChild);
      const blob=new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml;charset=utf-8"}),link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download=${escapeScriptString(options.filename ?? "mind-map")}.replace(/\\.md$/,"")+".svg";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
    });
  </script>
</body></html>`;
}
