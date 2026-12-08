* { box-sizing: border-box; }

html, body {
  margin: 0;
  height: 100%;
  background: #1c1b1a;
  color: #e8e6e1;
  font: 13px/1.4 -apple-system, "Helvetica Neue", Arial, sans-serif;
  overflow: hidden;
}

#stage { position: fixed; inset: 0; }
#stage canvas { display: block; touch-action: none; cursor: grab; }
#stage canvas.dragging { cursor: grabbing; }

/* heads-up text, view mode */
#hud { position: fixed; left: 20px; bottom: 18px; pointer-events: none; text-shadow: 0 1px 6px rgba(0,0,0,0.7); }
#vpName { font-size: 18px; letter-spacing: 0.02em; margin-bottom: 6px; opacity: 0; transition: opacity 0.6s; }
#vpName.show { opacity: 1; }
#hint { font-size: 12px; opacity: 0.85; transition: opacity 1.2s; }
#hint.hide { opacity: 0; }

/* dev panel */
#panel {
  display: none;
  position: fixed; right: 0; top: 0; bottom: 0;
  width: 310px;
  overflow-y: auto;
  background: rgba(27,27,27,0.96);
  border-left: 1px solid #2c2c2c;
  padding: 16px;
}
body.dev #panel { display: block; }
body.view #hint.devonly { display: none; }

h1 { font-size: 15px; margin: 0 0 8px; letter-spacing: 0.02em; }
h2 { font-size: 11px; margin: 0 0 8px; text-transform: uppercase; letter-spacing: 0.08em; color: #9a968d; font-weight: 600; }
section { margin-bottom: 18px; padding-bottom: 14px; border-bottom: 1px solid #2c2c2c; }
section:last-child { border-bottom: 0; }
#panel .hint { margin: 6px 0 8px; color: #8c887f; font-size: 12px; }

label { display: block; margin: 8px 0; }
label output { float: right; color: #9a968d; font-variant-numeric: tabular-nums; }
label input[type="range"] { width: 100%; margin: 4px 0 0; }
label.check { display: flex; gap: 8px; align-items: center; }
label.file input { display: block; margin-top: 6px; width: 100%; }

.list { list-style: none; margin: 0 0 10px; padding: 0; }
.list li { display: flex; align-items: center; gap: 8px; padding: 5px 8px; border-radius: 6px; cursor: pointer; }
.list li:hover { background: #242424; }
.list li.selected { background: #33301f; outline: 1px solid #ffd400; }
.list li span { flex: 1; }

.row { display: flex; gap: 8px; margin-bottom: 8px; }
.row button { flex: 1; }
.vp { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
.vp span { width: 16px; color: #9a968d; }
.vp button { flex: 1; }

button {
  width: 100%;
  background: #2a2a2a; color: #e8e6e1;
  border: 1px solid #3a3a3a; border-radius: 6px;
  padding: 7px 10px; font: inherit; cursor: pointer;
}
.row button, .vp button { width: auto; }
button:hover { background: #343434; }
#export { background: #e8e6e1; color: #151515; border-color: #e8e6e1; font-weight: 600; }
#export:hover { background: #fff; }

/* edit access prompt */
#gate { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.55); z-index: 10; }
#gate[hidden] { display: none; }
#gateForm { width: 280px; background: #1b1b1b; border: 1px solid #333; border-radius: 10px; padding: 18px; }
#gateForm label { margin: 0 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #9a968d; }
#gateWord { width: 100%; margin-bottom: 10px; padding: 8px 10px; background: #111; color: #e8e6e1; border: 1px solid #3a3a3a; border-radius: 6px; font: inherit; }
#gateMsg { margin: 8px 0 0; min-height: 1.2em; font-size: 12px; color: #e07a6a; }

/* faint edit button, bottom right, only visible on hover */
#editBtn { position: fixed; right: 14px; bottom: 14px; width: auto; padding: 5px 12px; opacity: 0; transition: opacity 0.2s; z-index: 5; }
#editBtn:hover, #editBtn:focus { opacity: 0.85; }
body.dev #editBtn { display: none; }

button:disabled { opacity: 0.4; cursor: default; }

section[hidden] { display: none; }