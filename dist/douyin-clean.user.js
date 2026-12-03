// ==UserScript==
// @name         抖音净化 · 自改版
// @namespace    local.douyin-clean.custom
// @version      0.4.9
// @description  抖音网页版净化（个人自改版：预判跳过广告、自动最高画质、自动清屏）
// @license      MIT
// @icon         https://lf1-cdn-tos.bytegoofy.com/goofy/ies/douyin_web/public/favicon.ico
// @homepageURL  https://github.com/RexzeLu/douyin-clean
// @downloadURL  https://raw.githubusercontent.com/RexzeLu/douyin-clean/main/dist/douyin-clean.user.js
// @updateURL    https://raw.githubusercontent.com/RexzeLu/douyin-clean/main/dist/douyin-clean.user.js
// @match        https://douyin.com/*
// @match        https://www.douyin.com/*
// @match        https://*.douyin.com/*
// @match        https://live.douyin.com/*
// @require      https://cdn.jsdelivr.net/npm/vue@3.5.38/dist/vue.global.prod.js
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==

(function(vue) {
	"use strict";
	var s = new Set();
	var _css = async (t) => {
		if (s.has(t)) return;
		s.add(t);
		((c) => {
			if (typeof GM_addStyle === "function") GM_addStyle(c);
			else (document.head || document.documentElement).appendChild(document.createElement("style")).append(c);
		})(t);
	};
	_css(" .fab[data-v-a5e22e61]{color:#ffffffb8;cursor:grab;touch-action:none;width:100%;height:100%;transition:transform .2s var(--fd-ease), border-radius .2s var(--fd-ease), color .2s, background-color .2s, border-color .2s, box-shadow .2s;background:#30303057;border:1px solid #ffffff1a;border-radius:10px;place-items:center;display:grid;position:relative;box-shadow:0 2px 8px #00000029}.fab[data-v-a5e22e61]:hover{color:#ffffffe6;background:#30303080;border-color:#ffffff24}.fab[data-v-a5e22e61]:active{transform:scale(.95)}.fab.open[data-v-a5e22e61]{color:#ffffffeb;background:#30303094;border-radius:50%}.fab.dragging[data-v-a5e22e61]{cursor:grabbing;transition:box-shadow .2s;transform:scale(1.04);box-shadow:0 4px 12px #0000003d}.mark[data-v-a5e22e61]{z-index:1;letter-spacing:.02em;transition:transform .3s var(--fd-ease);font-size:18px;font-weight:700;position:relative}.fab.open .mark[data-v-a5e22e61]{transform:scale(.9)}.sw[data-v-2ac69cbb]{background:var(--fd-surface-active);border:1px solid var(--fd-border);width:34px;height:20px;transition:background .25s var(--fd-ease-out), border-color .25s;border-radius:999px;flex:none;position:relative}.sw.on[data-v-2ac69cbb]{background:var(--fd-accent);box-shadow:0 0 0 1px var(--fd-accent-glow), 0 2px 10px -2px var(--fd-accent-glow);border-color:#0000}.sw.disabled[data-v-2ac69cbb]{opacity:.4;cursor:not-allowed}.knob[data-v-2ac69cbb]{width:14px;height:14px;transition:transform .32s var(--fd-ease);background:#fff;border-radius:50%;position:absolute;top:50%;left:2px;transform:translateY(-50%);box-shadow:0 1px 3px #0006}.sw.on .knob[data-v-2ac69cbb]{transform:translate(14px,-50%)}.fd-icon[data-v-453cacbe]{flex:none;display:block}.row[data-v-a2fa9db6]{text-align:left;cursor:pointer;border-radius:var(--fd-radius-sm);width:100%;transition:background .18s var(--fd-ease-out);align-items:center;gap:9px;padding:8px 10px;display:flex;position:relative}.row[data-v-a2fa9db6]:hover:not(.disabled){background:var(--fd-surface-hover)}.row[data-v-a2fa9db6]:before{content:\"\";background:var(--fd-accent);width:3px;height:0;transition:height .26s var(--fd-ease);border-radius:999px;position:absolute;top:50%;left:0;transform:translateY(-50%)}.row.on[data-v-a2fa9db6]:before{height:18px}.ico[data-v-a2fa9db6]{width:28px;height:28px;color:var(--fd-text-dim);background:var(--fd-surface-active);border:1px solid var(--fd-border);border-radius:7px;flex:none;place-items:center;transition:color .2s,background .2s,border-color .2s;display:grid}.row.on .ico[data-v-a2fa9db6]{color:var(--fd-cyan);background:#25f4ee14;border-color:#25f4ee38}.text[data-v-a2fa9db6]{flex-direction:column;flex:auto;gap:1px;min-width:0;display:flex}.label[data-v-a2fa9db6]{letter-spacing:.01em;color:var(--fd-text);font-size:12.5px;font-weight:540}.desc[data-v-a2fa9db6]{color:var(--fd-text-faint);white-space:nowrap;text-overflow:ellipsis;font-size:10.5px;overflow:hidden}.row.disabled[data-v-a2fa9db6]{cursor:not-allowed}.row.numeric[data-v-a2fa9db6]{cursor:default}.row.disabled .label[data-v-a2fa9db6],.row.disabled .desc[data-v-a2fa9db6],.row.disabled .ico[data-v-a2fa9db6]{opacity:.45}.num-wrap[data-v-a2fa9db6]{flex:none;align-items:center;gap:5px;display:flex}.num[data-v-a2fa9db6]{width:66px;height:26px;color:var(--fd-text);background:var(--fd-surface-active);border:1px solid var(--fd-border);font:inherit;border-radius:7px;outline:none;padding:0 7px;font-size:11.5px}.num[data-v-a2fa9db6]:focus{border-color:var(--fd-border-strong);box-shadow:0 0 0 2px #25f4ee24}.num[data-v-a2fa9db6]:disabled{opacity:.45;cursor:not-allowed}.unit[data-v-a2fa9db6]{min-width:18px;color:var(--fd-text-faint);font-size:10.5px}.panel[data-v-f40a3772]{background:var(--fd-bg);-webkit-backdrop-filter:blur(18px)saturate(140%);border:1px solid var(--fd-border);border-radius:var(--fd-radius);flex-direction:column;width:min(304px,100vw - 24px);height:min(468px,100vh - 84px);display:flex;overflow:hidden;box-shadow:0 0 24px #0000006b,inset 0 1px #ffffff0d}.head[data-v-f40a3772]{justify-content:space-between;align-items:center;padding:12px 12px 9px;display:flex}.brand[data-v-f40a3772]{align-items:center;gap:8px;min-width:0;display:flex}.mark[data-v-f40a3772]{color:#fff;background:var(--fd-accent);width:28px;height:28px;box-shadow:0 4px 14px -4px var(--fd-accent-glow);border-radius:8px;flex:none;place-items:center;font-size:15px;font-weight:700;display:grid}.titles[data-v-f40a3772]{min-width:0}.title[data-v-f40a3772]{letter-spacing:.02em;font-size:14px;font-weight:680}.sub[data-v-f40a3772]{color:var(--fd-text-dim);white-space:nowrap;text-overflow:ellipsis;font-size:11px;overflow:hidden}.close[data-v-f40a3772]{width:26px;height:26px;color:var(--fd-text-dim);border-radius:7px;flex:none;place-items:center;transition:background .18s,color .18s;display:grid}.close[data-v-f40a3772]:hover{background:var(--fd-surface-hover);color:var(--fd-text)}.master[data-v-f40a3772]{border-radius:var(--fd-radius-sm);background:var(--fd-surface);border:1px solid var(--fd-border);justify-content:space-between;align-items:center;margin:0 10px 9px;padding:8px 10px;transition:border-color .25s;display:flex}.master.on[data-v-f40a3772]{border-color:#25f4ee47}.master-text[data-v-f40a3772]{flex-direction:column;gap:1px;display:flex}.master-label[data-v-f40a3772]{font-size:12.5px;font-weight:600}.master-hint[data-v-f40a3772]{color:var(--fd-text-faint);font-size:10.5px}.tabs[data-v-f40a3772]{background:var(--fd-surface);border:1px solid var(--fd-border);border-radius:10px;gap:3px;margin:0 10px;padding:3px;display:flex;position:relative}.indicator[data-v-f40a3772]{background:var(--fd-surface-active);border:1px solid var(--fd-border-strong);width:calc(50% - 4.5px);height:calc(100% - 6px);transform:translateX(calc(var(--idx) * (100% + 3px)));transition:transform .32s var(--fd-ease);border-radius:8px;position:absolute;top:3px;left:3px}.tab[data-v-f40a3772]{z-index:1;color:var(--fd-text-dim);flex:1;justify-content:center;align-items:center;gap:5px;padding:6px 0;font-size:12.5px;font-weight:560;transition:color .2s;display:flex;position:relative}.tab.active[data-v-f40a3772]{color:var(--fd-text)}.count[data-v-f40a3772]{font-feature-settings:\"tnum\";min-width:18px;height:16px;color:var(--fd-text-dim);background:var(--fd-surface-active);border-radius:999px;place-items:center;padding:0 4px;font-size:10px;font-weight:600;display:grid}.tab.active .count[data-v-f40a3772]{color:#0b0b0f;background:var(--fd-cyan)}.body[data-v-f40a3772]{flex:auto;min-height:0;padding:7px 6px 4px;overflow-y:auto}.list[data-v-f40a3772]{flex-direction:column;gap:1px;display:flex}.swap-enter-active[data-v-f40a3772],.swap-leave-active[data-v-f40a3772]{transition:opacity .18s var(--fd-ease-out), transform .18s var(--fd-ease-out)}.swap-enter-from[data-v-f40a3772]{opacity:0;transform:translateY(6px)}.swap-leave-to[data-v-f40a3772]{opacity:0;transform:translateY(-6px)}.foot[data-v-f40a3772]{border-top:1px solid var(--fd-border);justify-content:space-between;align-items:center;padding:8px 12px 10px;display:flex}.reset[data-v-f40a3772]{color:var(--fd-text-dim);border-radius:8px;align-items:center;gap:5px;padding:5px 8px;font-size:11.5px;font-weight:540;transition:background .18s,color .18s;display:flex}.reset[data-v-f40a3772]:hover{background:var(--fd-surface-hover);color:var(--fd-text)}.foot-right[data-v-f40a3772]{align-items:center;gap:8px;min-width:0;display:flex}.diag[data-v-f40a3772]{color:var(--fd-text-faint);border:1px solid var(--fd-border);border-radius:6px;padding:4px 7px;font-size:10.5px;font-weight:540;transition:background .18s,color .18s,border-color .18s}.diag[data-v-f40a3772]:hover{background:var(--fd-surface-hover);border-color:var(--fd-border-strong);color:var(--fd-text)}.ver[data-v-f40a3772]{font-feature-settings:\"tnum\";letter-spacing:.04em;color:var(--fd-text-faint);font-size:10.5px}.dock[data-v-d88c985d]{z-index:2147483600;width:40px;height:40px;position:fixed}.fab-slot[data-v-d88c985d]{position:absolute;inset:0}.panel-slot[data-v-d88c985d]{position:absolute}.dock.up .panel-slot[data-v-d88c985d]{bottom:calc(100% + 10px)}.dock.down .panel-slot[data-v-d88c985d]{top:calc(100% + 10px)}.dock.right .panel-slot[data-v-d88c985d]{right:0}.dock.left .panel-slot[data-v-d88c985d]{left:0}.dock.up.right .panel-slot[data-v-d88c985d]{transform-origin:100% 100%}.dock.up.left .panel-slot[data-v-d88c985d]{transform-origin:0 100%}.dock.down.right .panel-slot[data-v-d88c985d]{transform-origin:100% 0}.dock.down.left .panel-slot[data-v-d88c985d]{transform-origin:0 0}.panel-enter-active[data-v-d88c985d]{transition:transform .36s var(--fd-ease), opacity .24s var(--fd-ease-out)}.panel-leave-active[data-v-d88c985d]{transition:transform .22s var(--fd-ease-out), opacity .18s var(--fd-ease-out)}.panel-enter-from[data-v-d88c985d],.panel-leave-to[data-v-d88c985d]{opacity:0;transform:translateY(12px)scale(.92)}.dock.down .panel-enter-from[data-v-d88c985d],.dock.down .panel-leave-to[data-v-d88c985d]{transform:translateY(-12px)scale(.92)}\n/*$vite$:1*/ ");
	_css("@import \"https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap\";.fd-root{--fd-bg:#252632f0;--fd-surface:#ffffff0f;--fd-surface-hover:#ffffff14;--fd-surface-active:#ffffff1f;--fd-border:#ffffff14;--fd-border-strong:#ffffff29;--fd-text:#ffffffe6;--fd-text-dim:#ffffffbf;--fd-text-faint:#ffffff80;--fd-cyan:#25f4ee;--fd-accent:#25f4ee;--fd-accent-glow:#25f4ee73;--fd-radius:12px;--fd-radius-sm:8px;--fd-ease:cubic-bezier(.34, 1.56, .64, 1);--fd-ease-out:cubic-bezier(.22, 1, .36, 1);--fd-font:\"Geist\", -apple-system, BlinkMacSystemFont, \"PingFang SC\", \"Microsoft YaHei\", \"Segoe UI\", sans-serif;--lightningcss-light: ;--lightningcss-dark:initial;color-scheme:dark}.fd-root,.fd-root *{box-sizing:border-box;margin:0;padding:0}.fd-root{font-family:var(--fd-font);color:var(--fd-text);-webkit-font-smoothing:antialiased;text-rendering:optimizelegibility;font-size:14px;line-height:1.45}.fd-root button{color:inherit;cursor:pointer;background:0 0;border:none;font-family:inherit}.fd-root ::-webkit-scrollbar{width:6px;height:6px}.fd-root ::-webkit-scrollbar-thumb{background:var(--fd-border-strong);border-radius:999px}.fd-root ::-webkit-scrollbar-track{background:0 0}");
	var _hoisted_1$5 = ["aria-label"];
	var FloatButton_vue_vue_type_script_setup_true_lang_default = (0, vue.defineComponent)({
		__name: "FloatButton",
		props: {
			open: { type: Boolean },
			dragging: { type: Boolean }
		},
		emits: ["toggle"],
		setup(__props) {
			return (_ctx, _cache) => {
				return (0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
					type: "button",
					class: (0, vue.normalizeClass)(["fab", {
						open: __props.open,
						dragging: __props.dragging
					}]),
					"aria-label": __props.open ? "关闭设置" : "打开抖音净化设置（可拖动）",
					onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("toggle"))
				}, [..._cache[1] || (_cache[1] = [(0, vue.createElementVNode)("span", { class: "mark" }, "净", -1)])], 10, _hoisted_1$5);
			};
		}
	});
	var _plugin_vue_export_helper_default = (sfc, props) => {
		const target = sfc.__vccOpts || sfc;
		for (const [key, val] of props) target[key] = val;
		return target;
	};
	var FloatButton_default = _plugin_vue_export_helper_default(FloatButton_vue_vue_type_script_setup_true_lang_default, [["__scopeId", "data-v-a5e22e61"]]);
	var _hoisted_1$4 = ["aria-checked", "disabled"];
	var FdSwitch_default = _plugin_vue_export_helper_default((0, vue.defineComponent)({
		__name: "FdSwitch",
		props: {
			modelValue: { type: Boolean },
			disabled: { type: Boolean }
		},
		emits: ["update:modelValue"],
		setup(__props, { emit: __emit }) {
			const emit = __emit;
			return (_ctx, _cache) => {
				return (0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
					type: "button",
					class: (0, vue.normalizeClass)(["sw", {
						on: __props.modelValue,
						disabled: __props.disabled
					}]),
					role: "switch",
					"aria-checked": __props.modelValue,
					disabled: __props.disabled,
					onClick: _cache[0] || (_cache[0] = (0, vue.withModifiers)(($event) => emit("update:modelValue", !__props.modelValue), ["stop"]))
				}, [..._cache[1] || (_cache[1] = [(0, vue.createElementVNode)("span", { class: "knob" }, null, -1)])], 10, _hoisted_1$4);
			};
		}
	}), [["__scopeId", "data-v-2ac69cbb"]]);
	var ICON_PATHS = {
		RiSpam2Line: "<path d=\"M15.936 2.50098L21.501 8.06595V15.936L15.936 21.501H8.06595L2.50098 15.936V8.06595L8.06595 2.50098H15.936ZM15.1076 4.50098H8.89437L4.50098 8.89437V15.1076L8.89437 19.501H15.1076L19.501 15.1076V8.89437L15.1076 4.50098ZM11.0002 15.0002H13.0002V17.0002H11.0002V15.0002ZM11.0002 7.00024H13.0002V13.0002H11.0002V7.00024Z\"></path>",
		RiHdLine: "<path d=\"M4 5V19H20V5H4ZM3 3H21C21.5523 3 22 3.44772 22 4V20C22 20.5523 21.5523 21 21 21H3C2.44772 21 2 20.5523 2 20V4C2 3.44772 2.44772 3 3 3ZM7.5 11.25H9.5V9H11V15H9.5V12.75H7.5V15H6V9H7.5V11.25ZM14.5 10.5V13.5H16C16.2761 13.5 16.5 13.2761 16.5 13V11C16.5 10.7239 16.2761 10.5 16 10.5H14.5ZM13 9H16C17.1046 9 18 9.89543 18 11V13C18 14.1046 17.1046 15 16 15H13V9Z\"></path>",
		RiShareForwardLine: "<path d=\"M13 14H11C7.54202 14 4.53953 15.9502 3.03239 18.8107C3.01093 18.5433 3 18.2729 3 18C3 12.4772 7.47715 8 13 8V2.5L23.5 11L13 19.5V14ZM11 12H15V15.3078L20.3214 11L15 6.69224V10H13C10.5795 10 8.41011 11.0749 6.94312 12.7735C8.20873 12.2714 9.58041 12 11 12Z\"></path>",
		RiStarLine: "<path d=\"M12.0006 18.26L4.94715 22.2082L6.52248 14.2799L0.587891 8.7918L8.61493 7.84006L12.0006 0.5L15.3862 7.84006L23.4132 8.7918L17.4787 14.2799L19.054 22.2082L12.0006 18.26ZM12.0006 15.968L16.2473 18.3451L15.2988 13.5717L18.8719 10.2674L14.039 9.69434L12.0006 5.27502L9.96214 9.69434L5.12921 10.2674L8.70231 13.5717L7.75383 18.3451L12.0006 15.968Z\"></path>",
		RiChat3Line: "<path d=\"M7.29117 20.8242L2 22L3.17581 16.7088C2.42544 15.3056 2 13.7025 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C10.2975 22 8.6944 21.5746 7.29117 20.8242ZM7.58075 18.711L8.23428 19.0605C9.38248 19.6745 10.6655 20 12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 13.3345 4.32549 14.6175 4.93949 15.7657L5.28896 16.4192L4.63416 19.3658L7.58075 18.711Z\"></path>",
		RiGiftLine: "<path d=\"M15.0049 2.00281C17.214 2.00281 19.0049 3.79367 19.0049 6.00281C19.0049 6.73184 18.8098 7.41532 18.4691 8.00392L23.0049 8.00281V10.0028H21.0049V20.0028C21.0049 20.5551 20.5572 21.0028 20.0049 21.0028H4.00488C3.4526 21.0028 3.00488 20.5551 3.00488 20.0028V10.0028H1.00488V8.00281L5.54065 8.00392C5.19992 7.41532 5.00488 6.73184 5.00488 6.00281C5.00488 3.79367 6.79574 2.00281 9.00488 2.00281C10.2001 2.00281 11.2729 2.52702 12.0058 3.35807C12.7369 2.52702 13.8097 2.00281 15.0049 2.00281ZM11.0049 10.0028H5.00488V19.0028H11.0049V10.0028ZM19.0049 10.0028H13.0049V19.0028H19.0049V10.0028ZM9.00488 4.00281C7.90031 4.00281 7.00488 4.89824 7.00488 6.00281C7.00488 7.05717 7.82076 7.92097 8.85562 7.99732L9.00488 8.00281H11.0049V6.00281C11.0049 5.00116 10.2686 4.1715 9.30766 4.02558L9.15415 4.00829L9.00488 4.00281ZM15.0049 4.00281C13.9505 4.00281 13.0867 4.81869 13.0104 5.85355L13.0049 6.00281V8.00281H15.0049C16.0592 8.00281 16.923 7.18693 16.9994 6.15207L17.0049 6.00281C17.0049 4.89824 16.1095 4.00281 15.0049 4.00281Z\"></path>",
		RiSparkling2Line: "<path d=\"M17.0007 1.20825 18.3195 3.68108 20.7923 4.99992 18.3195 6.31876 17.0007 8.79159 15.6818 6.31876 13.209 4.99992 15.6818 3.68108 17.0007 1.20825ZM10.6673 9.33325 15.6673 11.9999 10.6673 14.6666 8.00065 19.6666 5.33398 14.6666.333984 11.9999 5.33398 9.33325 8.00065 4.33325 10.6673 9.33325ZM11.4173 11.9999 9.18905 10.8115 8.00065 8.58325 6.81224 10.8115 4.58398 11.9999 6.81224 13.1883 8.00065 15.4166 9.18905 13.1883 11.4173 11.9999ZM19.6673 16.3333 18.0007 13.2083 16.334 16.3333 13.209 17.9999 16.334 19.6666 18.0007 22.7916 19.6673 19.6666 22.7923 17.9999 19.6673 16.3333Z\"></path>",
		RiChatOffLine: "<path d=\"M2.80777 1.3934L22.6068 21.1924L21.1925 22.6066L17.5846 18.9994L6.45516 19L2.00016 22.5V4C2.00016 3.8307 2.04223 3.67123 2.11649 3.53146L1.39355 2.80762L2.80777 1.3934ZM3.99955 5.4134L4.00016 18.3853L5.76349 17L15.5846 16.9994L3.99955 5.4134ZM21.0002 3C21.5524 3 22.0002 3.44772 22.0002 4V17.785L20.0002 15.785V5L9.21316 4.999L7.21416 3H21.0002Z\"></path>",
		RiShieldCheckLine: "<path d=\"M12 1L20.2169 2.82598C20.6745 2.92766 21 3.33347 21 3.80217V13.7889C21 15.795 19.9974 17.6684 18.3282 18.7812L12 23L5.6718 18.7812C4.00261 17.6684 3 15.795 3 13.7889V3.80217C3 3.33347 3.32553 2.92766 3.78307 2.82598L12 1ZM12 3.04879L5 4.60434V13.7889C5 15.1263 5.6684 16.3752 6.7812 17.1171L12 20.5963L17.2188 17.1171C18.3316 16.3752 19 15.1263 19 13.7889V4.60434L12 3.04879ZM16.4524 8.22183L17.8666 9.63604L11.5026 16L7.25999 11.7574L8.67421 10.3431L11.5019 13.1709L16.4524 8.22183Z\"></path>",
		RiFullscreenLine: "<path d=\"M8 3V5H4V9H2V3H8ZM2 21V15H4V19H8V21H2ZM22 21H16V19H20V15H22V21ZM22 9H20V5H16V3H22V9Z\"></path>",
		RiPlayCircleLine: "<path d=\"M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20ZM10.6219 8.41459L15.5008 11.6672C15.6846 11.7897 15.7343 12.0381 15.6117 12.2219C15.5824 12.2658 15.5447 12.3035 15.5008 12.3328L10.6219 15.5854C10.4381 15.708 10.1897 15.6583 10.0672 15.4745C10.0234 15.4088 10 15.3316 10 15.2526V8.74741C10 8.52649 10.1791 8.34741 10.4 8.34741C10.479 8.34741 10.5562 8.37078 10.6219 8.41459Z\"></path>",
		RiLiveLine: "<path d=\"M16 4C16.5523 4 17 4.44772 17 5V9.2L22.2133 5.55071C22.4395 5.39235 22.7513 5.44737 22.9096 5.6736C22.9684 5.75764 23 5.85774 23 5.96033V18.0397C23 18.3158 22.7761 18.5397 22.5 18.5397C22.3974 18.5397 22.2973 18.5081 22.2133 18.4493L17 14.8V19C17 19.5523 16.5523 20 16 20H2C1.44772 20 1 19.5523 1 19V5C1 4.44772 1.44772 4 2 4H16ZM15 6H3V18H15V6ZM7.4 8.82867C7.47607 8.82867 7.55057 8.85036 7.61475 8.8912L11.9697 11.6625C12.1561 11.7811 12.211 12.0284 12.0924 12.2148C12.061 12.2641 12.0191 12.306 11.9697 12.3375L7.61475 15.1088C7.42837 15.2274 7.18114 15.1725 7.06254 14.9861C7.02169 14.9219 7 14.8474 7 14.7713V9.22867C7 9.00776 7.17909 8.82867 7.4 8.82867ZM21 8.84131L17 11.641V12.359L21 15.1587V8.84131Z\"></path>",
		RiShoppingCart2Line: "<path d=\"M4.00488 16V4H2.00488V2H5.00488C5.55717 2 6.00488 2.44772 6.00488 3V15H18.4433L20.4433 7H8.00488V5H21.7241C22.2764 5 22.7241 5.44772 22.7241 6C22.7241 6.08176 22.7141 6.16322 22.6942 6.24254L20.1942 16.2425C20.083 16.6877 19.683 17 19.2241 17H5.00488C4.4526 17 4.00488 16.5523 4.00488 16ZM6.00488 23C4.90031 23 4.00488 22.1046 4.00488 21C4.00488 19.8954 4.90031 19 6.00488 19C7.10945 19 8.00488 19.8954 8.00488 21C8.00488 22.1046 7.10945 23 6.00488 23ZM18.0049 23C16.9003 23 16.0049 22.1046 16.0049 21C16.0049 19.8954 16.9003 19 18.0049 19C19.1095 19 20.0049 19.8954 20.0049 21C20.0049 22.1046 19.1095 23 18.0049 23Z\"></path>",
		RiUserLine: "<path d=\"M4 22C4 17.5817 7.58172 14 12 14C16.4183 14 20 17.5817 20 22H18C18 18.6863 15.3137 16 12 16C8.68629 16 6 18.6863 6 22H4ZM12 13C8.685 13 6 10.315 6 7C6 3.685 8.685 1 12 1C15.315 1 18 3.685 18 7C18 10.315 15.315 13 12 13ZM12 11C14.21 11 16 9.21 16 7C16 4.79 14.21 3 12 3C9.79 3 8 4.79 8 7C8 9.21 9.79 11 12 11Z\"></path>",
		RiHeartLine: "<path d=\"M12.001 4.52853C14.35 2.42 17.98 2.49 20.2426 4.75736C22.5053 7.02472 22.583 10.637 20.4786 12.993L11.9999 21.485L3.52138 12.993C1.41705 10.637 1.49571 7.01901 3.75736 4.75736C6.02157 2.49315 9.64519 2.41687 12.001 4.52853ZM18.827 6.1701C17.3279 4.66794 14.9076 4.60701 13.337 6.01687L12.0019 7.21524L10.6661 6.01781C9.09076 4.60597 6.67454 4.66808 5.17221 6.17041C3.68918 7.65345 3.61357 10.0301 4.97137 11.6045L11.9999 18.6438L19.0285 11.6045C20.3897 10.0282 20.3146 7.65564 18.827 6.1701Z\"></path>",
		RiHeadphoneLine: "<path d=\"M20 17.6073V19C20 21.2091 18.2091 23 16 23H13V21H16C17.1046 21 18 20.1046 18 19V18H16C14.8954 18 14 17.1046 14 16V12C14 10.8954 14.8954 10 16 10H17.9381C17.446 6.05369 14.0796 3 10 3C5.92038 3 2.55399 6.05369 2.06189 10H4C5.10457 10 6 10.8954 6 12V16C6 17.1046 5.10457 18 4 18H2C0.89543 18 0 17.1046 0 16V11C0 5.47715 4.47715 1 10 1C15.5228 1 20 5.47715 20 11V16L20 16.0083V17.6073ZM18 16V12H16V16H18ZM2 12V16H4V12H2Z\"></path>",
		RiMoreLine: "<path d=\"M4.5 10.5C3.675 10.5 3 11.175 3 12C3 12.825 3.675 13.5 4.5 13.5C5.325 13.5 6 12.825 6 12C6 11.175 5.325 10.5 4.5 10.5ZM19.5 10.5C18.675 10.5 18 11.175 18 12C18 12.825 18.675 13.5 19.5 13.5C20.325 13.5 21 12.825 21 12C21 11.175 20.325 10.5 19.5 10.5ZM12 10.5C11.175 10.5 10.5 11.175 10.5 12C10.5 12.825 11.175 13.5 12 13.5C12.825 13.5 13.5 12.825 13.5 12C13.5 11.175 12.825 10.5 12 10.5Z\"></path>",
		RiCloseLine: "<path d=\"M11.9997 10.5865L16.9495 5.63672L18.3637 7.05093L13.4139 12.0007L18.3637 16.9504L16.9495 18.3646L11.9997 13.4149L7.04996 18.3646L5.63574 16.9504L10.5855 12.0007L5.63574 7.05093L7.04996 5.63672L11.9997 10.5865Z\"></path>",
		RiRefreshLine: "<path d=\"M5.46257 4.43262C7.21556 2.91688 9.5007 2 12 2C17.5228 2 22 6.47715 22 12C22 14.1361 21.3302 16.1158 20.1892 17.7406L17 12H20C20 7.58172 16.4183 4 12 4C9.84982 4 7.89777 4.84827 6.46023 6.22842L5.46257 4.43262ZM18.5374 19.5674C16.7844 21.0831 14.4993 22 12 22C6.47715 22 2 17.5228 2 12C2 9.86386 2.66979 7.88416 3.8108 6.25944L7 12H4C4 16.4183 7.58172 20 12 20C14.1502 20 16.1022 19.1517 17.5398 17.7716L18.5374 19.5674Z\"></path>",
		RiCheckboxBlankCircleLine: "<path d=\"M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20Z\"></path>",
		RiEyeOffLine: "<path d=\"M2.5 12C4.5 8.5 7.8 6.5 12 6.5s7.5 2 9.5 5.5c-2 3.5-5.3 5.5-9.5 5.5S4.5 15.5 2.5 12Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"></path><circle cx=\"12\" cy=\"12\" r=\"2.7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\"></circle><path d=\"M4 4l16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"></path>"
	};
	function iconPath(name) {
		return ICON_PATHS[name] ?? ICON_PATHS.RiCheckboxBlankCircleLine;
	}
	var _hoisted_1$3 = [
		"width",
		"height",
		"innerHTML"
	];
	var FdIcon_default = _plugin_vue_export_helper_default((0, vue.defineComponent)({
		__name: "FdIcon",
		props: {
			name: {},
			size: { default: 20 }
		},
		setup(__props) {
			const props = __props;
			const inner = (0, vue.computed)(() => iconPath(props.name));
			return (_ctx, _cache) => {
				return (0, vue.openBlock)(), (0, vue.createElementBlock)("svg", {
					class: "fd-icon",
					viewBox: "0 0 24 24",
					width: __props.size,
					height: __props.size,
					fill: "currentColor",
					"aria-hidden": "true",
					innerHTML: inner.value
				}, null, 8, _hoisted_1$3);
			};
		}
	}), [["__scopeId", "data-v-453cacbe"]]);
	var _hoisted_1$2 = { class: "ico" };
	var _hoisted_2$1 = { class: "text" };
	var _hoisted_3$1 = { class: "label" };
	var _hoisted_4$1 = { class: "desc" };
	var _hoisted_5$1 = [
		"value",
		"min",
		"max",
		"step",
		"disabled"
	];
	var _hoisted_6$1 = {
		key: 0,
		class: "unit"
	};
	var ToggleRow_default = _plugin_vue_export_helper_default((0, vue.defineComponent)({
		__name: "ToggleRow",
		props: {
			item: {},
			modelValue: { type: [Boolean, Number] },
			disabled: { type: Boolean }
		},
		emits: ["update:modelValue"],
		setup(__props, { emit: __emit }) {
			const props = __props;
			const emit = __emit;
			function itemType() {
				return props.item.type ?? "boolean";
			}
			function booleanValue() {
				return props.modelValue === true;
			}
			function clampNumber(value) {
				const min = props.item.min ?? Number.NEGATIVE_INFINITY;
				const max = props.item.max ?? Number.POSITIVE_INFINITY;
				return Math.min(Math.max(value, min), max);
			}
			function toggle() {
				if (props.disabled || itemType() !== "boolean") return;
				emit("update:modelValue", !props.modelValue);
			}
			function updateNumber(event) {
				const input = event.target;
				const value = Number(input.value);
				if (!Number.isFinite(value)) return;
				emit("update:modelValue", clampNumber(value));
			}
			return (_ctx, _cache) => {
				return (0, vue.openBlock)(), (0, vue.createElementBlock)("div", {
					class: (0, vue.normalizeClass)(["row", {
						on: itemType() === "boolean" && __props.modelValue === true,
						disabled: __props.disabled,
						numeric: itemType() === "number"
					}]),
					onClick: toggle
				}, [
					(0, vue.createElementVNode)("span", _hoisted_1$2, [(0, vue.createVNode)(FdIcon_default, {
						name: __props.item.icon,
						size: 16
					}, null, 8, ["name"])]),
					(0, vue.createElementVNode)("span", _hoisted_2$1, [(0, vue.createElementVNode)("span", _hoisted_3$1, (0, vue.toDisplayString)(__props.item.label), 1), (0, vue.createElementVNode)("span", _hoisted_4$1, (0, vue.toDisplayString)(__props.item.disabledReason ?? __props.item.desc), 1)]),
					itemType() === "boolean" ? ((0, vue.openBlock)(), (0, vue.createBlock)(FdSwitch_default, {
						key: 0,
						"model-value": booleanValue(),
						disabled: __props.disabled,
						"onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => emit("update:modelValue", $event))
					}, null, 8, ["model-value", "disabled"])) : ((0, vue.openBlock)(), (0, vue.createElementBlock)("label", {
						key: 1,
						class: "num-wrap",
						onClick: _cache[1] || (_cache[1] = (0, vue.withModifiers)(() => {}, ["stop"]))
					}, [(0, vue.createElementVNode)("input", {
						class: "num",
						type: "number",
						value: __props.modelValue,
						min: __props.item.min,
						max: __props.item.max,
						step: __props.item.step ?? 1,
						disabled: __props.disabled,
						onChange: updateNumber
					}, null, 40, _hoisted_5$1), __props.item.unit ? ((0, vue.openBlock)(), (0, vue.createElementBlock)("span", _hoisted_6$1, (0, vue.toDisplayString)(__props.item.unit), 1)) : (0, vue.createCommentVNode)("", true)]))
				], 2);
			};
		}
	}), [["__scopeId", "data-v-a2fa9db6"]]);
	var gmGet = typeof GM_getValue === "function" ? GM_getValue : void 0;
	var gmSet = typeof GM_setValue === "function" ? GM_setValue : void 0;
	function loadValue(key, fallback) {
		try {
			if (gmGet) {
				const value = gmGet(key, null);
				return value == null ? fallback : value;
			}
			const raw = localStorage.getItem(key);
			return raw ? JSON.parse(raw) : fallback;
		} catch {
			return fallback;
		}
	}
	function saveValue(key, value) {
		try {
			if (gmSet) gmSet(key, value);
			else localStorage.setItem(key, JSON.stringify(value));
		} catch {}
	}
	var SCHEMA = [{
		id: "video",
		title: "视频",
		subtitle: "净化与增强短视频播放器",
		icon: "RiPlayCircleLine",
		items: [
			{
				key: "skipAd",
				label: "自动跳过广告",
				desc: "信息流刷到广告时自动下滑跳过",
				default: true,
				icon: "RiSpam2Line"
			},
			{
				key: "skipLive",
				label: "自动跳过直播",
				desc: "信息流刷到直播卡片时自动下滑跳过",
				default: true,
				icon: "RiLiveLine"
			},
			{
				key: "skipShop",
				label: "自动跳过购物",
				desc: "信息流刷到购物 / 带货内容时自动下滑跳过",
				default: false,
				icon: "RiShoppingCart2Line"
			},
			{
				key: "autoHD",
				label: "自动最高清晰度",
				desc: "播放时自动切换到最高画质",
				default: true,
				icon: "RiHdLine"
			},
			{
				key: "autoClean",
				label: "自动维持清屏",
				desc: "翻到下一条后自动重新打开「清屏」，画面始终只留视频",
				default: true,
				icon: "RiEyeOffLine"
			},
			{
				key: "hideHeader",
				label: "隐藏顶部栏",
				desc: "隐藏页面顶部栏，并释放其占用的 56px 高度",
				default: false,
				icon: "RiFullscreenLine"
			},
			{
				key: "hideNavigation",
				label: "隐藏导航栏",
				desc: "隐藏页面左侧导航栏",
				default: false,
				icon: "RiSpam2Line"
			},
			{
				key: "removeAvatar",
				label: "隐藏用户头像",
				desc: "移除播放器侧边的头像与关注入口",
				default: false,
				icon: "RiUserLine"
			},
			{
				key: "removeLike",
				label: "隐藏点赞按钮",
				desc: "移除播放器侧边的点赞入口",
				default: false,
				icon: "RiHeartLine"
			},
			{
				key: "removeShare",
				label: "隐藏分享按钮",
				desc: "移除播放器侧边的分享入口",
				default: false,
				icon: "RiShareForwardLine"
			},
			{
				key: "removeFavorite",
				label: "隐藏收藏按钮",
				desc: "移除播放器侧边的收藏入口",
				default: false,
				icon: "RiStarLine"
			},
			{
				key: "removeComment",
				label: "隐藏评论入口",
				desc: "移除播放器侧边的评论入口",
				default: false,
				icon: "RiChat3Line"
			},
			{
				key: "removeListen",
				label: "隐藏听抖音按钮",
				desc: "移除播放器侧边的“听抖音”入口",
				default: false,
				icon: "RiHeadphoneLine"
			},
			{
				key: "removeMore",
				label: "隐藏更多按钮",
				desc: "移除播放器侧边的“…”更多菜单入口",
				default: false,
				icon: "RiMoreLine"
			},
			{
				key: "detectInterval",
				type: "number",
				label: "检测间隔",
				desc: "广告 / 直播 / 购物检测频率",
				default: 500,
				min: 100,
				max: 5e3,
				step: 50,
				unit: "ms",
				icon: "RiRefreshLine"
			}
		]
	}, {
		id: "live",
		title: "直播",
		subtitle: "净化直播间，沉浸看播",
		icon: "RiLiveLine",
		items: [
			{
				key: "removeGiftBar",
				label: "移除礼物滚动条",
				desc: "隐藏顶部滚动的礼物横幅",
				default: true,
				icon: "RiGiftLine"
			},
			{
				key: "removeGiftAnim",
				label: "移除礼物动画",
				desc: "屏蔽全屏礼物特效与连击动画",
				default: true,
				icon: "RiSparkling2Line"
			},
			{
				key: "autoHD",
				label: "自动最高清晰度",
				desc: "进入直播间自动切换最高画质",
				default: true,
				icon: "RiHdLine"
			},
			{
				key: "removeAdvancedDanmaku",
				label: "移除高级弹幕",
				desc: "屏蔽彩色 / 特效 / 付费弹幕",
				default: true,
				icon: "RiChatOffLine"
			},
			{
				key: "removeRoomInfoTags",
				label: "移除直播间标签",
				desc: "隐藏顶部信息栏与“更多直播”等入口",
				default: true,
				icon: "RiSpam2Line"
			},
			{
				key: "blockGiftMsg",
				label: "自动屏蔽送礼信息",
				desc: "自动开启“屏蔽送礼信息”设置",
				default: true,
				icon: "RiShieldCheckLine"
			},
			{
				key: "cinemaMode",
				label: "沉浸式影院模式",
				desc: "暂未启用：直播 DOM 范围过大，待稳定选择器",
				default: false,
				icon: "RiFullscreenLine",
				disabled: true,
				disabledReason: "待稳定选择器"
			}
		]
	}];
	function createDefaultConfig() {
		const config = { enabled: true };
		for (const group of SCHEMA) {
			const groupConfig = {};
			for (const item of group.items) groupConfig[item.key] = item.default;
			config[group.id] = groupConfig;
		}
		return config;
	}
	var STORAGE_KEY = "fd_config";
	function hydrate() {
		const defaults = createDefaultConfig();
		const stored = loadValue(STORAGE_KEY, null);
		if (!stored) return defaults;
		if (typeof stored.enabled === "boolean") defaults.enabled = stored.enabled;
		for (const group of SCHEMA) {
			const storedGroup = stored[group.id];
			if (!storedGroup) continue;
			for (const item of group.items) {
				const value = storedGroup[item.key];
				const type = item.type ?? "boolean";
				if (type === "boolean" && typeof value === "boolean") defaults[group.id][item.key] = value;
				if (type === "number" && typeof value === "number" && Number.isFinite(value)) defaults[group.id][item.key] = value;
			}
		}
		return defaults;
	}
	var config = (0, vue.reactive)(hydrate());
	(0, vue.watch)(config, (value) => saveValue(STORAGE_KEY, value), { deep: true });
	function resetConfig() {
		const defaults = createDefaultConfig();
		config.enabled = defaults.enabled;
		for (const group of SCHEMA) Object.assign(config[group.id], defaults[group.id]);
	}
	function activeCount(groupId) {
		return Object.values(config[groupId]).filter((value) => value === true).length;
	}
	var BUILD_VERSION = "0.4.9";
	function stripText(text) {
		return text.replace(/[\s\u200b-\u200f\ufeff]+/g, "");
	}
	function isVisible(el) {
		const rect = el.getBoundingClientRect();
		return rect.width > 4 && rect.height > 4;
	}
	function centerOf(el) {
		const rect = el.getBoundingClientRect();
		return {
			x: rect.left + rect.width / 2,
			y: rect.top + rect.height / 2
		};
	}
	function boxOf(el) {
		const rect = el.getBoundingClientRect();
		return [
			Math.round(rect.left),
			Math.round(rect.top),
			Math.round(rect.width),
			Math.round(rect.height)
		];
	}
	function activeVideo() {
		const windowHeight = window.innerHeight || 0;
		const windowWidth = window.innerWidth || 0;
		let best = null;
		let bestScore = -1;
		for (const video of document.querySelectorAll("video")) {
			const rect = video.getBoundingClientRect();
			const visibleWidth = Math.min(rect.right, windowWidth) - Math.max(rect.left, 0);
			const visibleHeight = Math.min(rect.bottom, windowHeight) - Math.max(rect.top, 0);
			if (visibleWidth <= 0 || visibleHeight <= 0) continue;
			const score = visibleWidth * visibleHeight + (video.paused ? 0 : 1);
			if (score > bestScore) {
				bestScore = score;
				best = video;
			}
		}
		return best;
	}
	function mouseEvent(type, init = {}) {
		const base = {
			bubbles: true,
			cancelable: true,
			button: 0,
			...init
		};
		const view = document.defaultView;
		if (view) try {
			return new MouseEvent(type, {
				...base,
				view
			});
		} catch {}
		const plain = { ...base };
		delete plain.view;
		return new MouseEvent(type, plain);
	}
	function pointerEvent(type, init = {}) {
		if (typeof PointerEvent === "undefined") return null;
		const base = {
			bubbles: true,
			cancelable: true,
			button: 0,
			pointerId: 1,
			isPrimary: true,
			pointerType: "mouse",
			...init
		};
		const view = document.defaultView;
		if (view) try {
			return new PointerEvent(type, {
				...base,
				view
			});
		} catch {}
		const plain = { ...base };
		delete plain.view;
		try {
			return new PointerEvent(type, plain);
		} catch {
			return null;
		}
	}
	function pressElement(el) {
		const rect = el.getBoundingClientRect();
		const point = {
			clientX: Math.round(rect.left + rect.width / 2),
			clientY: Math.round(rect.top + rect.height / 2)
		};
		const down = pointerEvent("pointerdown", {
			...point,
			buttons: 1
		});
		if (down) el.dispatchEvent(down);
		el.dispatchEvent(mouseEvent("mousedown", {
			...point,
			buttons: 1
		}));
		const up = pointerEvent("pointerup", {
			...point,
			buttons: 0
		});
		if (up) el.dispatchEvent(up);
		el.dispatchEvent(mouseEvent("mouseup", {
			...point,
			buttons: 0
		}));
		el.click();
	}
	function mediaKeyOf$1(video) {
		const src = video.currentSrc || video.getAttribute("src") || "";
		if (!src) return "";
		const duration = Number.isFinite(video.duration) ? Math.round(video.duration) : 0;
		return `${src.slice(-48)}|${duration}|${video.videoWidth}x${video.videoHeight}`;
	}
	function feedRoot(video) {
		const videos = [...document.querySelectorAll("video")];
		let node = video?.parentElement ?? null;
		for (let depth = 0; node && depth < 8; depth += 1) {
			const candidate = node;
			if (videos.filter((item) => candidate.contains(item)).length >= 2) return candidate;
			node = node.parentElement;
		}
		return document.body;
	}
	var QUALITY_PRIORITY = [
		"超清4K",
		"超清2K",
		"高清1080P",
		"高清720P",
		"标清540P",
		"标清360P"
	];
	var GEAR_SELECTOR = ".gear.isSmoothSwitchClarityLogin";
	var ITEM_SELECTOR = ".virtual .item";
	var QUALITY_LABEL_RE = /^(智能|标清|高清|超清|蓝光|HDR|[24]K|1080P|720P|540P|360P)/;
	var CHECK_MS$1 = 1200;
	var MENU_WAIT_MS = 600;
	var VERIFY_MS = 900;
	var RETRY_COOLDOWN_MS = 2e3;
	var MAX_ATTEMPTS_PER_VIDEO = 6;
	var BUSY_WATCHDOG_MS = 15e3;
	var timer$3;
	var currentVideo = null;
	var currentMediaKey = "";
	var attempts = 0;
	var lastAttemptAt = 0;
	var busy = false;
	var done = false;
	var lastStrategy = "no-gear";
	var lastBefore = "";
	var lastAfter = "";
	var lastError = "";
	function isFeedHost$3() {
		return location.hostname === "www.douyin.com" || location.hostname === "douyin.com";
	}
	function enabled$2() {
		return config.enabled && config.video.autoHD === true;
	}
	function sleep$1(ms) {
		return new Promise((resolve) => {
			window.setTimeout(resolve, ms);
		});
	}
	function findGear(video) {
		const gears = [...document.querySelectorAll(GEAR_SELECTOR)].filter(isVisible);
		if (gears.length === 0) return null;
		if (gears.length === 1 || !video) return gears[0];
		const rect = video.getBoundingClientRect();
		const owned = gears.filter((gear) => {
			const point = centerOf(gear);
			return point.x >= rect.left && point.x <= rect.right && point.y >= rect.top - 12 && point.y <= rect.bottom + 60;
		});
		const pool = owned.length > 0 ? owned : gears;
		const target = {
			x: rect.right,
			y: rect.bottom
		};
		let best = pool[0];
		let bestDistance = Infinity;
		for (const gear of pool) {
			const point = centerOf(gear);
			const distance = Math.abs(point.x - target.x) + Math.abs(point.y - target.y);
			if (distance < bestDistance) {
				bestDistance = distance;
				best = gear;
			}
		}
		return best;
	}
	function currentLabel(gear) {
		if (!gear) return "";
		return stripText(gear.querySelector(".btn")?.textContent ?? "");
	}
	function isQualityItem(el) {
		const text = stripText(el.textContent ?? "");
		if (!text || text.length > 12) return false;
		if (!QUALITY_LABEL_RE.test(text)) return false;
		return !text.includes("登录");
	}
	function itemsOf(gear) {
		const scoped = gear ? [...gear.querySelectorAll(ITEM_SELECTOR)] : [];
		return (scoped.length > 0 ? scoped : [...document.querySelectorAll(ITEM_SELECTOR)]).filter(isQualityItem);
	}
	function pickBest(items) {
		for (const wanted of QUALITY_PRIORITY) {
			const hit = items.find((item) => stripText(item.textContent ?? "") === wanted);
			if (hit) return hit;
		}
		return null;
	}
	function fireMouse(el, type) {
		el.dispatchEvent(mouseEvent(type));
	}
	function firePointer(el, type, buttons) {
		const event = pointerEvent(type, { buttons });
		if (event) el.dispatchEvent(event);
	}
	function press(el) {
		pressElement(el);
	}
	var forceStyle = null;
	function forceMenuVisible(on) {
		if (on) {
			if (forceStyle || !document.head) return;
			forceStyle = document.createElement("style");
			forceStyle.textContent = `${GEAR_SELECTOR} .virtual{display:block!important;opacity:1!important;visibility:visible!important;pointer-events:auto!important;}`;
			document.head.appendChild(forceStyle);
			return;
		}
		if (forceStyle) {
			forceStyle.remove();
			forceStyle = null;
		}
	}
	function settled(before) {
		const after = currentLabel(findGear(activeVideo()));
		lastAfter = after;
		if (after.length > 0 && after !== before) {
			done = true;
			return true;
		}
		return false;
	}
	function clickVisibleItem() {
		const visible = itemsOf(findGear(activeVideo())).filter(isVisible);
		if (visible.length === 0) return false;
		const pick = pickBest(visible);
		if (!pick) return false;
		press(pick);
		return true;
	}
	async function runAttempt() {
		const gear = findGear(activeVideo());
		if (!gear) {
			lastStrategy = "no-gear";
			return;
		}
		const before = currentLabel(gear);
		lastBefore = before;
		const target = pickBest(itemsOf(gear));
		if (!target) {
			lastStrategy = "no-items";
			return;
		}
		if (before === stripText(target.textContent ?? "")) {
			lastStrategy = "already-best";
			lastAfter = before;
			done = true;
			return;
		}
		lastStrategy = "direct";
		press(target);
		await sleep$1(VERIFY_MS);
		if (settled(before)) return;
		lastStrategy = "click-gear";
		press(gear);
		await sleep$1(MENU_WAIT_MS);
		if (clickVisibleItem()) {
			await sleep$1(VERIFY_MS);
			if (settled(before)) return;
		}
		lastStrategy = "hover";
		firePointer(gear, "pointerover", 0);
		firePointer(gear, "pointerenter", 0);
		fireMouse(gear, "mouseover");
		fireMouse(gear, "mousemove");
		await sleep$1(MENU_WAIT_MS);
		if (clickVisibleItem()) {
			await sleep$1(VERIFY_MS);
			if (settled(before)) return;
		}
		lastStrategy = "forced";
		forceMenuVisible(true);
		await sleep$1(300);
		press(pickBest(itemsOf(findGear(activeVideo()))) ?? target);
		await sleep$1(VERIFY_MS);
		settled(before);
	}
	function attemptSwitch() {
		if (busy || done) return;
		busy = true;
		attempts += 1;
		lastAttemptAt = Date.now();
		runAttempt().catch((error) => {
			lastError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
			console.error("[fuck-douyin] quality 尝试失败 →", error);
		}).finally(() => {
			forceMenuVisible(false);
			busy = false;
		});
	}
	function mediaKeyOf(video) {
		if (!video) return "";
		return `${video.currentSrc || video.getAttribute("src") || ""}|${Number.isFinite(video.duration) ? Math.round(video.duration) : 0}`;
	}
	function switchVideo(video) {
		const key = mediaKeyOf(video);
		if (video === currentVideo && key === currentMediaKey) return;
		currentVideo = video;
		currentMediaKey = key;
		attempts = 0;
		lastAttemptAt = 0;
		done = false;
		busy = false;
		lastStrategy = "no-gear";
		lastBefore = "";
		lastAfter = "";
		lastError = "";
	}
	function tick$2() {
		if (!enabled$2()) {
			currentVideo = null;
			currentMediaKey = "";
			attempts = 0;
			lastAttemptAt = 0;
			busy = false;
			done = false;
			return;
		}
		if (busy && Date.now() - lastAttemptAt > BUSY_WATCHDOG_MS) {
			busy = false;
			forceMenuVisible(false);
			lastError = lastError || "attempt 超时未收尾，已强制释放";
		}
		switchVideo(activeVideo());
		if (done || busy) return;
		if (attempts >= MAX_ATTEMPTS_PER_VIDEO) return;
		if (Date.now() - lastAttemptAt < RETRY_COOLDOWN_MS) return;
		attemptSwitch();
	}
	function startQualityEngine() {
		if (timer$3 !== void 0) return;
		if (!isFeedHost$3()) return;
		timer$3 = window.setInterval(tick$2, CHECK_MS$1);
		tick$2();
	}
	function debugQuality() {
		const video = activeVideo();
		const gear = findGear(video);
		const gears = [...document.querySelectorAll(GEAR_SELECTOR)].map((el) => ({
			box: boxOf(el),
			visible: isVisible(el),
			label: currentLabel(el).slice(0, 24),
			scopedItems: el.querySelectorAll(ITEM_SELECTOR).length
		}));
		const items = [...document.querySelectorAll(ITEM_SELECTOR)].filter(isQualityItem).map((el) => ({
			text: stripText(el.textContent ?? "").slice(0, 16),
			box: boxOf(el),
			visible: isVisible(el),
			selected: el.classList.contains("selected")
		}));
		return {
			enabled: enabled$2(),
			video: video ? {
				box: boxOf(video),
				paused: video.paused,
				src: (video.currentSrc || "").slice(0, 40)
			} : null,
			videoCount: document.querySelectorAll("video").length,
			gears,
			items,
			visibleItems: itemsOf(gear).filter(isVisible).length,
			state: {
				attempts,
				busy,
				done,
				sinceAttemptMs: Date.now() - lastAttemptAt,
				strategy: lastStrategy,
				before: lastBefore,
				after: lastAfter,
				error: lastError
			}
		};
	}
	function forceQualityAttempt() {
		attempts = 0;
		lastAttemptAt = 0;
		done = false;
		busy = false;
		attemptSwitch();
	}
	var TOAST_ID = "fd-feature-toast";
	var hideTimer;
	var removeTimer;
	function showToast(text) {
		let el = document.getElementById(TOAST_ID);
		if (!el) {
			el = document.createElement("div");
			el.id = TOAST_ID;
			el.style.cssText = [
				"position:fixed",
				"top:15%",
				"left:50%",
				"transform:translate(-50%,-50%)",
				"background:rgba(0,0,0,0.85)",
				"color:#fff",
				"padding:10px 20px",
				"border-radius:50px",
				"z-index:2147483647",
				"font-size:14px",
				"font-weight:bold",
				"pointer-events:none",
				"box-shadow:0 4px 12px rgba(0,0,0,0.4)",
				"backdrop-filter:blur(4px)",
				"transition:opacity 0.3s",
				"font-family:system-ui,-apple-system,sans-serif"
			].join(";");
			document.body.appendChild(el);
		}
		if (hideTimer) clearTimeout(hideTimer);
		if (removeTimer) clearTimeout(removeTimer);
		el.textContent = text;
		el.style.opacity = "1";
		hideTimer = window.setTimeout(() => {
			const node = document.getElementById(TOAST_ID);
			if (!node) return;
			node.style.opacity = "0";
			removeTimer = window.setTimeout(() => node.remove(), 500);
		}, 1500);
	}
	var DEFAULT_DETECT_INTERVAL_MS = 500;
	var MIN_DETECT_INTERVAL_MS = 100;
	var MAX_DETECT_INTERVAL_MS = 5e3;
	var COOLDOWN_MS$1 = 350;
	var CUT_RATIO = .45;
	var SILENCE_RATIO = .02;
	var ADVANCE_RETRY_MS = [
		120,
		170,
		240
	];
	var CUT_MS = 700;
	var CUT_TAIL_MS = 220;
	var GIVE_UP_MS = 1200;
	var MIN_CLASSIFY_MS = 60;
	var MUTATION_TICK_MS = 40;
	var BAND_PAD = 56;
	var AD_LABEL_MAX_TEXT_LENGTH = 12;
	var AD_LABEL_MAX_WIDTH = 160;
	var AD_LABEL_MAX_HEIGHT = 56;
	var AD_CTA_MAX_TEXT_LENGTH = 24;
	var AD_CTA_MAX_WIDTH = 260;
	var AD_CTA_MAX_HEIGHT = 72;
	var AD_LABEL_RE = /(^|[·|｜/\\\-【[(（])(?:广告|品牌广告)([·|｜/\\\-】\])）]|$)/;
	var AD_CTA_RE = /推广|赞助|立即(了解|查看|领取|体验|下载|预约|咨询|购买)|去看看|查看详情|了解详情/;
	var AD_BADGE_PATH_PREFIX = "M9.492 2.004";
	var verdicts = new WeakMap();
	var timer$2;
	var observer;
	var rafId = 0;
	var skipUntil = 0;
	var dirty = true;
	var lastClassifyAt = 0;
	var lastClassifyMs = 0;
	var tickScheduled = false;
	var lastScanError = "";
	var lastAction = "";
	var advanceStat = {
		presses: 0,
		ms: -1
	};
	var lastWatched = null;
	var stats = {
		walked: 0,
		matched: 0
	};
	var advancing = false;
	var failedVideo = null;
	var failedUntil = 0;
	function detectInterval() {
		const value = config.video.detectInterval;
		if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_DETECT_INTERVAL_MS;
		return Math.min(Math.max(value, MIN_DETECT_INTERVAL_MS), MAX_DETECT_INTERVAL_MS);
	}
	function isFeedHost$2() {
		return location.hostname === "www.douyin.com" || location.hostname === "douyin.com";
	}
	function visibleRatio(video) {
		const rect = video.getBoundingClientRect();
		if (rect.height <= 0) return 0;
		const height = window.innerHeight || 0;
		const visible = Math.min(rect.bottom, height) - Math.max(rect.top, 0);
		if (visible <= 0) return 0;
		return visible / Math.min(rect.height, height);
	}
	var CUT_ATTR = "data-fd-cut";
	var CUT_STYLE_ID = "fd-cut-style";
	var cutRoot = null;
	var cutTimer = 0;
	var cutPoller = 0;
	var cutArmedAt = 0;
	function ensureCutStyle() {
		if (document.getElementById(CUT_STYLE_ID) || !document.head) return;
		const style = document.createElement("style");
		style.id = CUT_STYLE_ID;
		style.textContent = `[${CUT_ATTR}],[${CUT_ATTR}] *{transition-duration:1ms!important;transition-delay:0s!important;}`;
		document.head.appendChild(style);
	}
	function collapseAnimations() {
		if (!cutRoot) return;
		let animations;
		try {
			animations = cutRoot.getAnimations({ subtree: true });
		} catch {
			return;
		}
		for (const animation of animations) try {
			animation.finish();
		} catch {}
	}
	function clearCutMarks() {
		for (const el of document.querySelectorAll(`[${CUT_ATTR}]`)) el.removeAttribute(CUT_ATTR);
	}
	function armFastCut(target) {
		const root = feedRoot(target ?? activeVideo());
		if (!root || root === document.body || root === document.documentElement) return;
		clearCutMarks();
		ensureCutStyle();
		cutRoot = root;
		cutArmedAt = Date.now();
		root.setAttribute(CUT_ATTR, "");
		collapseAnimations();
		window.clearTimeout(cutTimer);
		window.clearInterval(cutPoller);
		cutPoller = window.setInterval(collapseAnimations, 16);
		cutTimer = window.setTimeout(disarmFastCut, CUT_MS);
	}
	function disarmFastCut() {
		window.clearTimeout(cutTimer);
		window.clearInterval(cutPoller);
		cutPoller = 0;
		cutRoot = null;
		clearCutMarks();
	}
	function keepCutTail() {
		if (!cutRoot) {
			disarmFastCut();
			return;
		}
		window.clearTimeout(cutTimer);
		cutTimer = window.setTimeout(disarmFastCut, CUT_TAIL_MS);
	}
	function nextButton(video) {
		const buttons = [...document.querySelectorAll(".xgplayer-playswitch-next")];
		if (buttons.length === 0) return null;
		if (buttons.length === 1 || !video) return buttons[0];
		const rect = video.getBoundingClientRect();
		const middle = rect.top + rect.height / 2;
		let best = buttons[0];
		let bestDistance = Infinity;
		for (const button of buttons) {
			const box = button.getBoundingClientRect();
			const distance = Math.abs(box.top + box.height / 2 - middle);
			if (distance < bestDistance) {
				bestDistance = distance;
				best = button;
			}
		}
		return best;
	}
	function pressNext() {
		const button = nextButton(activeVideo());
		if (!button) return false;
		pressElement(button);
		return true;
	}
	function scrollContainer(video) {
		let node = video?.parentElement ?? null;
		for (let depth = 0; node && depth < 16; depth += 1) {
			if (node.scrollHeight > node.clientHeight + 8) {
				const overflow = getComputedStyle(node).overflowY;
				if (overflow === "auto" || overflow === "scroll" || overflow === "overlay") return node;
			}
			node = node.parentElement;
		}
		return null;
	}
	function pitchOf(video) {
		if (!video) return window.innerHeight;
		const rect = video.getBoundingClientRect();
		let pitch = Infinity;
		for (const other of document.querySelectorAll("video")) {
			if (other === video) continue;
			const gap = other.getBoundingClientRect().top - rect.top;
			if (gap > 10 && gap < pitch) pitch = gap;
		}
		if (Number.isFinite(pitch)) return Math.round(pitch);
		return Math.round(rect.height) || window.innerHeight;
	}
	var silenced = null;
	var silenceTimer = 0;
	function silenceForSkip(video) {
		if (silenced && silenced.video === video) return;
		if (silenced) restoreAudio();
		silenced = {
			video,
			muted: video.muted,
			volume: video.volume
		};
		video.muted = true;
		video.volume = 0;
		window.clearTimeout(silenceTimer);
		silenceTimer = window.setTimeout(restoreAudio, 3e3);
	}
	function restoreAudio() {
		window.clearTimeout(silenceTimer);
		silenceTimer = 0;
		const state = silenced;
		silenced = null;
		if (!state) return;
		state.video.muted = state.muted;
		state.video.volume = state.volume;
	}
	var movingForward = true;
	var inputDirection = 0;
	var inputDirectionAt = 0;
	var INPUT_WINDOW_MS = 900;
	function noteInput(direction) {
		inputDirection = direction;
		inputDirectionAt = Date.now();
	}
	function onWheelInput(event) {
		if (event.deltaY === 0) return;
		noteInput(event.deltaY > 0 ? 1 : -1);
	}
	function onKeyInput(event) {
		if (event.key === "ArrowDown" || event.key === "PageDown") noteInput(1);
		else if (event.key === "ArrowUp" || event.key === "PageUp") noteInput(-1);
	}
	var pointerStartY = -1;
	function onPointerDown(event) {
		if (!event.isPrimary) return;
		pointerStartY = event.clientY;
	}
	function onPointerMove(event) {
		if (!event.isPrimary || pointerStartY < 0) return;
		const delta = event.clientY - pointerStartY;
		if (Math.abs(delta) < 12) return;
		noteInput(delta < 0 ? 1 : -1);
		pointerStartY = event.clientY;
	}
	function onPointerUp() {
		pointerStartY = -1;
	}
	function isBelow(anchor, other) {
		const position = anchor.compareDocumentPosition(other);
		if (position & Node.DOCUMENT_POSITION_FOLLOWING) return true;
		if (position & Node.DOCUMENT_POSITION_PRECEDING) return false;
		return true;
	}
	function noteCardChange(previous, current) {
		if (!current) return;
		if (Date.now() - inputDirectionAt <= INPUT_WINDOW_MS) {
			movingForward = inputDirection >= 0;
			return;
		}
		movingForward = previous ? isBelow(previous, current) : true;
	}
	function movedOnFrom(video, startTop, startKey) {
		if (activeVideo() !== video) return true;
		if (Math.abs(video.getBoundingClientRect().top - startTop) > 40) return true;
		const key = mediaKeyOf$1(video);
		return startKey !== "" && key !== "" && key !== startKey;
	}
	function advanceOne() {
		const video = activeVideo();
		if (!video) return;
		advancing = true;
		armFastCut();
		const startTop = video.getBoundingClientRect().top;
		const startKey = mediaKeyOf$1(video);
		const pressedAt = Date.now();
		let presses = 0;
		const succeed = () => {
			advancing = false;
			skipUntil = Date.now() + 120;
			failedVideo = null;
			restoreAudio();
			advanceStat.presses = presses;
			advanceStat.ms = Date.now() - pressedAt;
			keepCutTail();
		};
		const giveUp = () => {
			advancing = false;
			lastAction = `all-failed(${presses})`;
			advanceStat.presses = presses;
			advanceStat.ms = -1;
			failedVideo = video;
			failedUntil = Date.now() + GIVE_UP_MS;
			skipUntil = Date.now() + GIVE_UP_MS;
			disarmFastCut();
			restoreAudio();
		};
		const onCheck = () => {
			if (movedOnFrom(video, startTop, startKey)) {
				lastAction = presses > 1 ? `next-button ×${presses} ✓` : "next-button ✓";
				succeed();
				return;
			}
			if (presses >= ADVANCE_RETRY_MS.length) {
				giveUp();
				return;
			}
			presses += 1;
			lastAction = `next-button ×${presses}`;
			armFastCut();
			if (!pressNext()) {
				giveUp();
				return;
			}
			window.setTimeout(onCheck, ADVANCE_RETRY_MS[presses - 1]);
		};
		if (!pressNext()) {
			advancing = false;
			lastAction = "no-next-button";
			disarmFastCut();
			return;
		}
		presses = 1;
		lastAction = "next-button";
		window.setTimeout(onCheck, ADVANCE_RETRY_MS[0]);
	}
	function bandsOf(videos) {
		return videos.map((video) => {
			const rect = video.getBoundingClientRect();
			return {
				video,
				top: rect.top - BAND_PAD,
				bottom: rect.bottom + BAND_PAD,
				left: rect.left - 40,
				right: rect.right + 40,
				middle: rect.top + rect.height / 2
			};
		});
	}
	function ownerOf(rect, bands) {
		if (rect.width < 2 || rect.height < 2) return null;
		const x = rect.left + rect.width / 2;
		const y = rect.top + rect.height / 2;
		let best = null;
		let bestDistance = Infinity;
		for (const band of bands) {
			if (x < band.left || x > band.right) continue;
			if (y < band.top || y > band.bottom) continue;
			const distance = Math.abs(y - band.middle);
			if (distance < bestDistance) {
				bestDistance = distance;
				best = band.video;
			}
		}
		return best;
	}
	function mark(video, kind, strong) {
		const verdict = verdicts.get(video);
		if (!verdict) return;
		verdict[kind] = true;
		if (kind === "ad" && strong) verdict.adStrong = true;
	}
	function assign(rect, kind, bands, strong = false) {
		const owner = ownerOf(rect, bands);
		if (owner) mark(owner, kind, strong);
	}
	function handleText(node, text, bands) {
		let kind = null;
		let maxWidth = Infinity;
		let maxHeight = Infinity;
		let strong = false;
		if (text.length <= AD_LABEL_MAX_TEXT_LENGTH && AD_LABEL_RE.test(text)) {
			kind = "ad";
			strong = true;
			maxWidth = AD_LABEL_MAX_WIDTH;
			maxHeight = AD_LABEL_MAX_HEIGHT;
		} else if (AD_CTA_RE.test(text)) {
			kind = "ad";
			maxWidth = AD_CTA_MAX_WIDTH;
			maxHeight = AD_CTA_MAX_HEIGHT;
		} else if (text === "直播中") kind = "live";
		else if (text === "购物" || text === "购物车") kind = "shop";
		if (!kind) return;
		stats.matched += 1;
		const el = node.parentElement;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		if (rect.width < 2 || rect.height < 2) return;
		if (rect.width > maxWidth || rect.height > maxHeight) return;
		assign(rect, kind, bands, strong);
	}
	function walkText(root, bands) {
		const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
		let node = walker.nextNode();
		while (node) {
			const raw = node.nodeValue;
			if (raw !== null && raw.length > 0 && raw.length <= 40) {
				stats.walked += 1;
				const text = stripText(raw);
				if (text.length > 0 && text.length <= AD_CTA_MAX_TEXT_LENGTH) handleText(node, text, bands);
			}
			node = walker.nextNode();
		}
	}
	function classify() {
		const videos = [...document.querySelectorAll("video")];
		for (const video of videos) verdicts.set(video, {
			ad: false,
			live: false,
			shop: false,
			adStrong: false
		});
		if (videos.length === 0) return;
		const root = feedRoot(activeVideo());
		const bands = bandsOf(videos);
		stats = {
			walked: 0,
			matched: 0
		};
		for (const path of root.querySelectorAll(`path[d^="${AD_BADGE_PATH_PREFIX}"]`)) {
			const svg = path.closest("svg");
			if (svg) {
				stats.matched += 1;
				assign(svg.getBoundingClientRect(), "ad", bands, true);
			}
		}
		for (const entry of root.querySelectorAll("[data-e2e=\"video-cart-entry\"]")) {
			stats.matched += 1;
			assign(entry.getBoundingClientRect(), "shop", bands);
		}
		walkText(root, bands);
	}
	function classifyIfNeeded(force = false) {
		const now = Date.now();
		if (!force && now - lastClassifyAt < MIN_CLASSIFY_MS) return;
		if (!force && !dirty && now - lastClassifyAt < DEFAULT_DETECT_INTERVAL_MS) return;
		lastClassifyAt = now;
		dirty = false;
		const started = performance.now();
		try {
			classify();
			lastScanError = "";
		} catch (error) {
			lastScanError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
			console.error("[fuck-douyin] skip 扫描失败 →", error);
		}
		lastClassifyMs = Math.round(performance.now() - started);
	}
	function skipMessageFor(verdict) {
		if (!verdict) return null;
		if (verdict.ad && config.video.skipAd === true) return "发现广告，已跳过";
		if (verdict.shop && config.video.skipShop === true) return "发现购物，已跳过";
		if (verdict.live && config.video.skipLive === true) return "发现直播，已跳过";
		return null;
	}
	function decide(video) {
		if (!video || !config.enabled) return;
		if (advancing) return;
		const now = Date.now();
		if (now < skipUntil) return;
		if (video === failedVideo && now < failedUntil) return;
		const message = skipMessageFor(verdicts.get(video));
		if (!message) return;
		if (!movingForward) return;
		const ratio = visibleRatio(video);
		if (ratio > SILENCE_RATIO) silenceForSkip(video);
		if (ratio < CUT_RATIO) return;
		skipUntil = now + COOLDOWN_MS$1;
		showToast(message);
		advanceOne();
	}
	function incomingCard() {
		const height = window.innerHeight || 0;
		const current = activeVideo();
		let best = null;
		let bestTop = Infinity;
		for (const video of document.querySelectorAll("video")) {
			if (video === current) continue;
			const rect = video.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) continue;
			if (rect.top <= 2 || rect.top >= height) continue;
			if (rect.bottom <= height + 2) continue;
			if (rect.top < bestTop) {
				bestTop = rect.top;
				best = video;
			}
		}
		return best;
	}
	var lastIncoming = null;
	function collapseIncoming() {
		if (!config.enabled || advancing) return;
		const entering = incomingCard();
		if (!entering) {
			lastIncoming = null;
			return;
		}
		if (Date.now() - inputDirectionAt <= INPUT_WINDOW_MS ? inputDirection < 0 : !movingForward) return;
		if (entering !== lastIncoming) {
			lastIncoming = entering;
			if (!skipMessageFor(verdicts.get(entering))) {
				if (cutRoot !== null) disarmFastCut();
				return;
			}
			classifyIfNeeded(true);
		}
		if (skipMessageFor(verdicts.get(entering))) {
			silenceForSkip(entering);
			if (cutRoot === null) armFastCut(entering);
			else collapseAnimations();
			return;
		}
		if (cutRoot !== null) disarmFastCut();
	}
	function tick$1() {
		if (!config.enabled) return;
		classifyIfNeeded();
		decide(activeVideo());
	}
	function watchFrame() {
		rafId = window.requestAnimationFrame(watchFrame);
		if (document.hidden || !config.enabled) return;
		collapseIncoming();
		const current = activeVideo();
		if (silenced) {
			const box = silenced.video.getBoundingClientRect();
			if (box.bottom <= 0 || box.top >= window.innerHeight) restoreAudio();
		}
		if (current !== lastWatched) {
			noteCardChange(lastWatched, current);
			lastWatched = current;
			if (current) {
				dirty = true;
				if (!verdicts.get(current)) classifyIfNeeded(true);
			}
		}
		decide(current);
	}
	function scheduleTick() {
		if (tickScheduled) return;
		tickScheduled = true;
		window.setTimeout(() => {
			tickScheduled = false;
			tick$1();
		}, MUTATION_TICK_MS);
	}
	function onMediaEvent(event) {
		const target = event.target;
		if (!(target instanceof HTMLVideoElement)) return;
		dirty = true;
		if (target === activeVideo()) {
			if (!verdicts.get(target)) classifyIfNeeded(true);
			decide(target);
		}
		scheduleTick();
	}
	function observe() {
		if (observer || !document.body) return;
		observer = new MutationObserver(() => {
			dirty = true;
			scheduleTick();
		});
		observer.observe(document.body, {
			childList: true,
			subtree: true
		});
		for (const type of [
			"play",
			"playing",
			"loadeddata",
			"durationchange"
		]) document.addEventListener(type, onMediaEvent, true);
	}
	function startLoop() {
		if (timer$2 !== void 0) return;
		clearCutMarks();
		window.addEventListener("wheel", onWheelInput, {
			capture: true,
			passive: true
		});
		window.addEventListener("keydown", onKeyInput, { capture: true });
		window.addEventListener("pointerdown", onPointerDown, {
			capture: true,
			passive: true
		});
		window.addEventListener("pointermove", onPointerMove, {
			capture: true,
			passive: true
		});
		window.addEventListener("pointerup", onPointerUp, {
			capture: true,
			passive: true
		});
		window.addEventListener("pointercancel", onPointerUp, {
			capture: true,
			passive: true
		});
		observe();
		watchFrame();
		tick$1();
		timer$2 = window.setInterval(scheduleTick, detectInterval());
	}
	function startSkipEngine() {
		if (!isFeedHost$2()) return;
		if (document.body) {
			startLoop();
			return;
		}
		window.addEventListener("DOMContentLoaded", startLoop, { once: true });
	}
	function debugSkip() {
		const videos = [...document.querySelectorAll("video")];
		const current = activeVideo();
		const root = feedRoot(current);
		const scroller = scrollContainer(current);
		return {
			enabled: config.enabled,
			flags: {
				skipAd: config.video.skipAd,
				skipShop: config.video.skipShop,
				skipLive: config.video.skipLive
			},
			feedRoot: {
				isBody: root === document.body,
				tag: root.tagName,
				cls: String(root.className).slice(0, 60)
			},
			videoCount: videos.length,
			currentVideoIndex: current ? videos.indexOf(current) : -1,
			videos: videos.map((video, index) => {
				const rect = video.getBoundingClientRect();
				return {
					index,
					slot: rect.top < -10 ? "prev" : rect.top > window.innerHeight - 10 ? "next" : "current",
					box: boxOf(video),
					ratio: Math.round(visibleRatio(video) * 100) / 100,
					paused: video.paused,
					verdict: verdicts.get(video) ?? null
				};
			}),
			lastClassifyMs,
			sinceClassifyMs: Date.now() - lastClassifyAt,
			stats,
			canPressNext: nextButton(current) !== null,
			scroller: scroller ? {
				cls: String(scroller.className).slice(0, 40),
				top: Math.round(scroller.scrollTop),
				scrollHeight: scroller.scrollHeight,
				clientHeight: scroller.clientHeight
			} : null,
			pitch: pitchOf(current),
			advancing,
			movingForward,
			silenced: silenced !== null,
			cut: {
				armed: cutRoot !== null,
				forMs: cutRoot ? Date.now() - cutArmedAt : 0,
				marks: document.querySelectorAll(`[${CUT_ATTR}]`).length
			},
			raf: rafId !== 0,
			lastAction,
			lastAdvance: {
				presses: advanceStat.presses,
				ms: advanceStat.ms
			},
			incoming: (() => {
				const card = incomingCard();
				return card ? skipMessageFor(verdicts.get(card)) : null;
			})(),
			inputDirection,
			lastScanError,
			now: Date.now()
		};
	}
	function forceSkipScan() {
		lastClassifyAt = 0;
		dirty = true;
		skipUntil = 0;
		advancing = false;
		failedUntil = 0;
		tick$1();
	}
	var STYLE_ID$1 = "fd-live-style";
	var HIDDEN_CLASS = "fd-live-hidden";
	var CHECK_MS = 1500;
	var QUALITY_DELAY_MS = 5e3;
	var timer$1;
	var triedQuality = false;
	var triedGiftSettings = false;
	var applyingGiftSettings = false;
	var lastRoomKey = "";
	var lastSettingsKey = "";
	function isLiveHost() {
		return location.hostname === "live.douyin.com";
	}
	function enabled$1(key) {
		return config.enabled && config.live[key] === true;
	}
	function syncRoomState() {
		const roomKey = location.pathname;
		const settingsKey = [
			enabled$1("removeGiftAnim"),
			enabled$1("removeAdvancedDanmaku"),
			enabled$1("blockGiftMsg")
		].join(":");
		if (roomKey === lastRoomKey && settingsKey === lastSettingsKey) return;
		lastRoomKey = roomKey;
		lastSettingsKey = settingsKey;
		triedQuality = false;
		triedGiftSettings = false;
	}
	function css$1() {
		const rules = [];
		if (enabled$1("removeGiftBar")) rules.push("#BottomLayout{display:none!important;}", ".xg-inner-controls{bottom:8px!important;}");
		if (enabled$1("removeGiftAnim")) rules.push("#flutterLike{display:none!important;}", ".VLPIYL3T{display:none!important;}", ".gpFFz2G_{display:none!important;}");
		if (enabled$1("removeAdvancedDanmaku")) rules.push(".YqmICJp1{opacity:0!important;}", ".webcast-chatroom___bottom-message{opacity:0!important;}", ".Mv2estbj{display:none!important;}", ".Y0sC3Fms{display:none!important;}", ".ZUGMpBcb{display:none!important;}");
		if (enabled$1("removeRoomInfoTags")) rules.push(`.${HIDDEN_CLASS}{display:none!important;}`, "#room_info_bar{display:none!important;}");
		return rules.join("\n");
	}
	function syncStyle$1() {
		let style = document.getElementById(STYLE_ID$1);
		if (!style) {
			style = document.createElement("style");
			style.id = STYLE_ID$1;
			document.head.appendChild(style);
		}
		style.textContent = css$1();
	}
	function removeHiddenMarkers() {
		for (const el of document.querySelectorAll(`.${HIDDEN_CLASS}`)) el.classList.remove(HIDDEN_CLASS);
	}
	function normalizeText(el) {
		return el.textContent?.replace(/\s+/g, "") ?? "";
	}
	function pointsToLiveHome(anchor) {
		try {
			const url = new URL(anchor.href, location.href);
			return url.hostname === "live.douyin.com" && url.pathname === "/";
		} catch {
			return false;
		}
	}
	function hideSmallAnchorContainer(anchor) {
		const parent = anchor.parentElement;
		if (parent && parent.childElementCount === 1) {
			parent.classList.add(HIDDEN_CLASS);
			return;
		}
		anchor.classList.add(HIDDEN_CLASS);
	}
	function syncRoomInfoTags() {
		if (!enabled$1("removeRoomInfoTags")) {
			removeHiddenMarkers();
			return;
		}
		for (const anchor of document.querySelectorAll("a[href]")) {
			if (!pointsToLiveHome(anchor)) continue;
			if (!normalizeText(anchor).includes("更多直播")) continue;
			hideSmallAnchorContainer(anchor);
		}
	}
	function sleep(ms) {
		return new Promise((resolve) => window.setTimeout(resolve, ms));
	}
	function dispatchMouse(el, type, x, y) {
		el.dispatchEvent(mouseEvent(type, {
			clientX: x,
			clientY: y
		}));
	}
	function simulateClick(el) {
		const rect = el.getBoundingClientRect();
		const x = rect.left + rect.width / 2;
		const y = rect.top + rect.height / 2;
		for (const type of [
			"mouseenter",
			"mouseover",
			"mousemove",
			"mousedown",
			"mouseup",
			"click"
		]) dispatchMouse(el, type, x, y);
	}
	function activatePlayer(player) {
		player.classList.remove("douyin-player-inactive");
		player.classList.add("douyin-player-active", "douyin-player-focus");
		const rect = player.getBoundingClientRect();
		const x = rect.left + rect.width / 2;
		const y = rect.top + rect.height / 2;
		dispatchMouse(document, "mousemove", x, y);
		dispatchMouse(player, "mousemove", x, y);
	}
	async function waitForElement(selector, timeoutMs) {
		const deadline = Date.now() + timeoutMs;
		while (Date.now() < deadline) {
			const element = document.querySelector(selector);
			if (element) return element;
			await sleep(100);
		}
		return null;
	}
	async function openPanel(player, buttonSelector, panelSelector) {
		activatePlayer(player);
		await sleep(300);
		const button = document.querySelector(buttonSelector);
		if (!button) return null;
		const playerRect = player.getBoundingClientRect();
		const buttonRect = button.getBoundingClientRect();
		const buttonX = buttonRect.left + buttonRect.width / 2;
		const buttonY = buttonRect.top + buttonRect.height / 2;
		for (const [x, y] of [
			[playerRect.left + playerRect.width / 2, playerRect.top + playerRect.height / 2],
			[buttonX, playerRect.top + playerRect.height * .85],
			[buttonX, buttonY]
		]) {
			dispatchMouse(document, "mousemove", x, y);
			dispatchMouse(player, "mousemove", x, y);
		}
		await sleep(150);
		simulateClick(button);
		const panel = await waitForElement(panelSelector, 1200);
		panel?.style.removeProperty("display");
		return panel;
	}
	function closePanel(panel) {
		panel.style.display = "none";
	}
	function clickOriginalQuality() {
		if (!enabled$1("autoHD") || triedQuality) return false;
		const controls = document.querySelector("div.douyin-player-controls-right");
		if (!controls) return false;
		for (const el of controls.querySelectorAll(".tmNdnn5Q")) {
			if (!el.textContent?.includes("原画")) continue;
			el.click();
			triedQuality = true;
			return true;
		}
		return false;
	}
	function isSwitchChecked(el) {
		const attrOwner = el.matches("[aria-checked], [data-state]") ? el : el.querySelector("[aria-checked], [data-state]");
		const ariaChecked = attrOwner?.getAttribute("aria-checked");
		if (ariaChecked === "true") return true;
		if (ariaChecked === "false") return false;
		const dataState = attrOwner?.getAttribute("data-state");
		if (dataState === "checked" || dataState === "on" || dataState === "open") return true;
		if (dataState === "unchecked" || dataState === "off" || dataState === "closed") return false;
		const input = el.matches("input") ? el : el.querySelector("input[type=\"checkbox\"]");
		if (input) return input.checked;
		return el.classList.contains("SpsbqNUm");
	}
	function findToggle(panel, labelText) {
		for (const label of panel.querySelectorAll("*")) {
			if (label.children.length > 0 || !normalizeText(label).includes(labelText)) continue;
			let row = label.parentElement;
			while (row && row !== panel) {
				const toggle = row.querySelector(".dNuSIvAp");
				if (toggle) return toggle;
				row = row.parentElement;
			}
		}
		return null;
	}
	async function setNamedToggle(panel, label, desiredOn) {
		const toggle = findToggle(panel, label);
		if (!toggle) return "missing";
		if (isSwitchChecked(toggle) === desiredOn) return "settled";
		simulateClick(toggle);
		for (let attempt = 0; attempt < 5; attempt += 1) {
			await sleep(100);
			if (isSwitchChecked(toggle) === desiredOn) return "changed";
		}
		return "missing";
	}
	function combineResults(results) {
		if (results.some((result) => result === "panel-missing")) return "panel-missing";
		if (results.some((result) => result === "missing")) return "missing";
		if (results.some((result) => result === "changed")) return "changed";
		return "settled";
	}
	async function configureDanmakuPanel(player) {
		const targets = [];
		if (enabled$1("blockGiftMsg")) targets.push(["送礼信息", false], ["福袋口令", false]);
		if (enabled$1("removeAdvancedDanmaku")) targets.push(["高级弹幕", false]);
		if (targets.length === 0) return "settled";
		const panel = await openPanel(player, "[data-e2e=\"danmaku-setting-icon\"]", ".UMXOdhRc");
		if (!panel) return "panel-missing";
		try {
			const results = [];
			for (const [label, desiredOn] of targets) results.push(await setNamedToggle(panel, label, desiredOn));
			return combineResults(results);
		} finally {
			await sleep(200);
			closePanel(panel);
		}
	}
	async function configureGiftPanel(player) {
		if (!enabled$1("removeGiftAnim")) return "settled";
		const panel = await openPanel(player, "[data-e2e=\"gift-setting\"]", ".BMrAdi9a");
		if (!panel) return "panel-missing";
		try {
			return await setNamedToggle(panel, "屏蔽礼物特效", true);
		} finally {
			await sleep(200);
			closePanel(panel);
		}
	}
	async function applyGiftSettings() {
		if (!enabled$1("removeGiftAnim") && !enabled$1("removeAdvancedDanmaku") && !enabled$1("blockGiftMsg") || triedGiftSettings || applyingGiftSettings) return false;
		const player = document.querySelector(".F5Mbv3g1");
		if (!player) return false;
		const runKey = `${lastRoomKey}|${lastSettingsKey}`;
		applyingGiftSettings = true;
		try {
			const danmakuResult = await configureDanmakuPanel(player);
			await sleep(500);
			const result = combineResults([danmakuResult, await configureGiftPanel(player)]);
			if (runKey === `${lastRoomKey}|${lastSettingsKey}` && result !== "panel-missing") triedGiftSettings = true;
			return result === "changed";
		} finally {
			applyingGiftSettings = false;
		}
	}
	function tick() {
		syncRoomState();
		syncStyle$1();
		syncRoomInfoTags();
		clickOriginalQuality();
		applyGiftSettings();
	}
	function startLiveEngine() {
		if (timer$1 !== void 0) return;
		if (!isLiveHost()) return;
		syncStyle$1();
		window.setTimeout(() => {
			clickOriginalQuality();
		}, QUALITY_DELAY_MS);
		timer$1 = window.setInterval(tick, CHECK_MS);
		tick();
	}
	var STYLE_ID = "fd-video-actions-style";
	function isFeedHost$1() {
		return location.hostname === "www.douyin.com" || location.hostname === "douyin.com";
	}
	function enabled(key) {
		return config.enabled && config.video[key] === true;
	}
	function css() {
		const rules = [`:root{--header-height:${enabled("hideHeader") ? "0px" : "56px"};}`];
		if (enabled("hideHeader")) rules.push("#douyin-header{display:none!important;}");
		if (enabled("hideNavigation")) rules.push("#douyin-navigation{display:none!important;}");
		if (enabled("removeAvatar")) rules.push("div:has(>[data-e2e=\"video-avatar\"]){display:none!important;}", "div:has(>[data-e2e=\"feed-follow-icon\"]){display:none!important;}", "div:has(>a[href*=\"//live.douyin.com\"]){display:none!important;}");
		if (enabled("removeLike")) rules.push("[data-e2e=\"video-player-digg\"]{display:none!important;}", "div[style*=\"position: relative\"]:has(>[data-e2e=\"video-player-digg\"]){display:none!important;}");
		if (enabled("removeShare")) rules.push("[data-e2e=\"video-player-share\"]{display:none!important;}");
		if (enabled("removeFavorite")) rules.push("[data-e2e=\"video-player-collect\"]{display:none!important;}");
		if (enabled("removeComment")) rules.push("[data-e2e=\"feed-comment-icon\"]{display:none!important;}", "div[style*=\"position: relative\"]:has(>[data-e2e=\"feed-comment-icon\"]){display:none!important;}");
		if (enabled("removeListen")) rules.push("div[aria-describedby]:not(:has([data-e2e])):has(+ [data-e2e=\"video-play-more\"]){display:none!important;}");
		if (enabled("removeMore")) rules.push("[data-e2e=\"video-play-more\"]{display:none!important;}");
		return rules.join("\n");
	}
	function syncStyle() {
		let style = document.getElementById(STYLE_ID);
		const text = css();
		if (!text) {
			style?.remove();
			return;
		}
		if (!style) {
			style = document.createElement("style");
			style.id = STYLE_ID;
			document.head.appendChild(style);
		}
		style.textContent = text;
	}
	function startVideoActionsEngine() {
		if (!isFeedHost$1()) return;
		syncStyle();
		(0, vue.watch)(() => [
			config.enabled,
			config.video.hideHeader,
			config.video.hideNavigation,
			config.video.removeAvatar,
			config.video.removeLike,
			config.video.removeShare,
			config.video.removeFavorite,
			config.video.removeComment,
			config.video.removeListen,
			config.video.removeMore
		], syncStyle);
	}
	var LABEL_EXACT = /^清屏$/;
	var POLL_MS = 400;
	var SETTLE_MS = 700;
	var SCAN_MS = 700;
	var MAX_ATTEMPTS = 3;
	var COOLDOWN_MS = 3e4;
	var REAPPLY_GAP = 300;
	var CYCLE_FLOOR_MS = 1200;
	var PINK_MIN = 80;
	var startedAt = Date.now();
	var notes = [];
	var timer;
	var started = false;
	var desiredOn = true;
	var lastPressAt = 0;
	var userClickAt = 0;
	var attempt = 0;
	var presses = 0;
	var cooldownUntil = 0;
	var lastResult = "no-switch";
	var lastAccent = 0;
	var cardKey = "";
	var keySeen = false;
	var cardDirty = false;
	var cyclePresses = 0;
	var lastCycleAt = 0;
	function sameCardAs(video, el) {
		if (!video) return false;
		let node = el;
		for (let depth = 0; depth < 14 && node; depth += 1, node = node.parentElement) if (node.contains(video)) return true;
		return false;
	}
	function scanCandidates() {
		const video = activeVideo();
		const vr = video?.getBoundingClientRect() ?? null;
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode(node) {
			const data = node.nodeValue;
			if (!data) return NodeFilter.FILTER_REJECT;
			const text = data.trim();
			if (text.length > 3) return NodeFilter.FILTER_REJECT;
			return LABEL_EXACT.test(text) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
		} });
		const out = [];
		let seen = 0;
		for (let node = walker.nextNode(); node && seen < 400; node = walker.nextNode()) {
			const el = node.parentElement;
			if (!el) continue;
			const r = el.getBoundingClientRect();
			if (r.width < 4 || r.height < 4) continue;
			seen += 1;
			const sw = switchNear(el);
			if (!sw) continue;
			const area = overlapArea(r);
			out.push({
				label: el,
				sw,
				shown: isShown(el) && isShown(sw),
				inView: area > 0,
				sameCard: sameCardAs(video, el),
				near: vr ? -Math.abs(r.bottom - vr.bottom) : 0,
				score: area
			});
			if (out.length >= 20) break;
		}
		out.sort((a, b) => {
			if (a.shown !== b.shown) return a.shown ? -1 : 1;
			if (a.inView !== b.inView) return a.inView ? -1 : 1;
			if (a.near !== b.near) return b.near - a.near;
			if (a.sameCard !== b.sameCard) return a.sameCard ? -1 : 1;
			return b.score - a.score;
		});
		return out;
	}
	function findCandidate() {
		const list = scanCandidates();
		const painted = list.filter((c) => c.shown && c.inView);
		if (painted.length) return painted[0];
		return list.filter((c) => c.inView)[0] ?? list[0] ?? null;
	}
	function isFeedHost() {
		return location.hostname === "www.douyin.com" || location.hostname === "douyin.com";
	}
	function note(el, state, result) {
		notes.push({
			at: Date.now() - startedAt,
			result,
			found: Boolean(el),
			state,
			accent: lastAccent,
			desired: desiredOn,
			presses,
			attempt
		});
		if (notes.length > 24) notes.shift();
	}
	function overlapArea(r) {
		const w = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0);
		const h = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
		return w > 0 && h > 0 ? w * h : 0;
	}
	function layoutSig() {
		const video = activeVideo();
		if (!video) return null;
		const out = [];
		let node = video;
		for (let depth = 0; depth < 3 && node; depth += 1, node = node.parentElement) {
			const r = node.getBoundingClientRect();
			out.push(Math.round(r.width), Math.round(r.height), Math.round(r.left), Math.round(r.top));
		}
		return out.length === 12 ? out : null;
	}
	function isShown(el) {
		let node = el;
		for (let depth = 0; depth < 12 && node; depth += 1, node = node.parentElement) {
			const style = getComputedStyle(node);
			if (style.display === "none") return false;
			if (style.visibility === "hidden" || style.visibility === "collapse") return false;
			if (Number(style.opacity) < .05) return false;
		}
		return true;
	}
	function switchNear(label) {
		const lr = label.getBoundingClientRect();
		let scope = label.parentElement;
		for (let depth = 0; depth < 4 && scope; depth += 1, scope = scope.parentElement) {
			let best = null;
			let bestRight = -Infinity;
			let bestWidth = 0;
			for (const el of scope.querySelectorAll("*")) {
				const r = el.getBoundingClientRect();
				if (r.width < 16 || r.width > 96) continue;
				if (r.height < 8 || r.height > 44) continue;
				if (r.right > lr.left + 2) continue;
				if (r.right < lr.left - 140) continue;
				if (Math.min(r.bottom, lr.bottom) - Math.max(r.top, lr.top) < Math.min(r.height, lr.height) * .5) continue;
				const closer = r.right > bestRight + 1;
				const tieWider = Math.abs(r.right - bestRight) <= 1 && r.width > bestWidth;
				if (closer || tieWider) {
					bestRight = r.right;
					bestWidth = r.width;
					best = el;
				}
			}
			if (best) return best;
		}
		return null;
	}
	var cached = null;
	var cachedKey = "";
	var lastScanAt = 0;
	var videoIds = new WeakMap();
	var nextVideoId = 1;
	var labelIds = new WeakMap();
	var nextLabelId = 1;
	function videoKey() {
		const video = activeVideo();
		if (!video) return "";
		let base = mediaKeyOf$1(video);
		if (!base) {
			let id = videoIds.get(video);
			if (id === void 0) {
				id = nextVideoId;
				nextVideoId += 1;
				videoIds.set(video, id);
			}
			base = `el${id}`;
		}
		const dur = Number.isFinite(video.duration) ? Math.round(video.duration * 10) : 0;
		return `${base}|${dur}`;
	}
	function cardId(cand) {
		if (!cand) return videoKey();
		let id = labelIds.get(cand.label);
		if (id === void 0) {
			id = nextLabelId;
			nextLabelId += 1;
			labelIds.set(cand.label, id);
		}
		return `${videoKey()}#${id}`;
	}
	function ensureCandidate() {
		const now = Date.now();
		const key = videoKey();
		const fresh = now - lastScanAt < SCAN_MS;
		const usable = Boolean(cached && cached.label.isConnected && cached.sw.isConnected && isShown(cached.sw) && overlapArea(cached.label.getBoundingClientRect()) > 0);
		if (usable && fresh && key === cachedKey) return cached;
		if (fresh && key === cachedKey) return usable ? cached : null;
		lastScanAt = now;
		cached = findCandidate();
		cachedKey = key;
		return cached;
	}
	function accentScore(el) {
		let score = 0;
		const nodes = [el, ...el.querySelectorAll("*")].slice(0, 16);
		for (const node of nodes) {
			const style = getComputedStyle(node);
			for (const raw of [
				style.backgroundColor,
				style.backgroundImage,
				style.borderColor
			]) {
				if (!raw || raw === "none") continue;
				const colors = raw.match(/rgba?\([^)]*\)/g);
				if (!colors) continue;
				for (const color of colors) {
					const nums = color.match(/[\d.]+/g)?.map(Number);
					if (!nums || nums.length < 3) continue;
					const r = nums[0];
					const g = nums[1];
					if ((nums.length > 3 ? nums[3] : 1) < .25) continue;
					if (r < 150) continue;
					if (g > r - 60) continue;
					score = Math.max(score, r - g);
				}
			}
		}
		return score;
	}
	function readState(el) {
		const aria = el.getAttribute("aria-checked") ?? el.getAttribute("aria-pressed");
		if (aria === "true") return true;
		if (aria === "false") return false;
		if (el instanceof HTMLInputElement && el.type === "checkbox") return el.checked;
		lastAccent = accentScore(el);
		return lastAccent >= PINK_MIN;
	}
	function targetsFor(sw) {
		const list = [];
		const r = sw.getBoundingClientRect();
		const hit = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
		if (hit instanceof HTMLElement && (hit === sw || sw.contains(hit))) list.push(hit);
		if (!list.includes(sw)) list.push(sw);
		const parent = sw.parentElement;
		if (parent && parent !== document.body && parent !== document.documentElement) {
			if (!list.includes(parent)) list.push(parent);
		}
		return list;
	}
	function evaluate() {
		if (!config.enabled || config.video.autoClean !== true) {
			lastResult = "disabled";
			note(null, null, "disabled");
			return;
		}
		const now = Date.now();
		if (now < cooldownUntil) {
			lastResult = "detect-failed";
			note(cached?.sw ?? null, null, "detect-failed");
			return;
		}
		if (now - userClickAt < 400) {
			lastResult = "settling";
			note(cached?.sw ?? null, null, "settling");
			return;
		}
		const cand = ensureCandidate();
		if (!cand) {
			attempt = 0;
			lastResult = "no-switch";
			note(null, null, "no-switch");
			return;
		}
		const sw = cand.sw;
		const on = readState(sw);
		const key = cardId(cand);
		if (!keySeen) {
			keySeen = true;
			cardKey = key;
		} else if (key !== cardKey) {
			cardKey = key;
			attempt = 0;
			lastPressAt = 0;
			if (desiredOn && now - lastCycleAt > CYCLE_FLOOR_MS) {
				cardDirty = true;
				cyclePresses = 0;
			}
		}
		if (!desiredOn) {
			attempt = 0;
			cardDirty = false;
			cyclePresses = 0;
			lastResult = "synced";
			note(sw, on, "synced");
			return;
		}
		const targets = targetsFor(sw);
		if (cardDirty) {
			if (now - lastPressAt < REAPPLY_GAP) {
				lastResult = "settling";
				note(sw, on, "settling");
				return;
			}
			if (cyclePresses === 0) {
				lastPressAt = now;
				presses += 1;
				lastResult = "pressed";
				pressElement(targets[0]);
				if (on) {
					cyclePresses = 1;
					window.setTimeout(() => {
						if (targets[0].isConnected) evaluate();
					}, 320);
				} else {
					cardDirty = false;
					lastCycleAt = now;
					attempt = 0;
				}
				note(sw, on, "pressed");
				return;
			}
			if (on) {
				attempt += 1;
				if (attempt >= Math.min(targets.length, MAX_ATTEMPTS)) {
					attempt = 0;
					cyclePresses = 0;
					cardDirty = false;
					cooldownUntil = now + COOLDOWN_MS;
					lastResult = "detect-failed";
					note(sw, on, "detect-failed");
					return;
				}
			} else {
				attempt = 0;
				cyclePresses = 0;
				cardDirty = false;
				lastCycleAt = now;
			}
			lastPressAt = now;
			presses += 1;
			lastResult = "pressed";
			pressElement(targets[Math.min(attempt, targets.length - 1)]);
			if (!cardDirty) attempt = 0;
			note(sw, on, "pressed");
			return;
		}
		if (on) {
			attempt = 0;
			lastResult = "synced";
			note(sw, on, "synced");
			return;
		}
		if (lastPressAt && now - lastPressAt < SETTLE_MS) {
			lastResult = "settling";
			note(sw, on, "settling");
			return;
		}
		if (attempt >= Math.min(targets.length, MAX_ATTEMPTS)) {
			attempt = 0;
			cooldownUntil = now + COOLDOWN_MS;
			lastResult = "detect-failed";
			note(sw, on, "detect-failed");
			return;
		}
		const target = targets[Math.min(attempt, targets.length - 1)];
		attempt += 1;
		lastPressAt = now;
		presses += 1;
		lastResult = "pressed";
		pressElement(target);
		note(sw, on, "pressed");
	}
	function schedule() {
		if (timer !== void 0) window.clearInterval(timer);
		timer = void 0;
		if (!config.enabled || config.video.autoClean !== true) return;
		evaluate();
		timer = window.setInterval(evaluate, POLL_MS);
	}
	var kickHandle;
	function kick() {
		if (kickHandle !== void 0) return;
		kickHandle = window.setTimeout(() => {
			kickHandle = void 0;
			if (config.enabled && config.video.autoClean === true) evaluate();
		}, 150);
	}
	var moveAt = 0;
	function onMove() {
		const now = Date.now();
		if (now - moveAt < 400) return;
		moveAt = now;
		if (config.enabled && config.video.autoClean === true) evaluate();
	}
	function onAnyClick(event) {
		if (Date.now() - lastPressAt < 600) return;
		const target = event.target;
		const sw = cached?.sw;
		if (!target || !sw || !sw.isConnected) return;
		if (sw !== target && !sw.contains(target)) return;
		userClickAt = Date.now();
		window.setTimeout(() => {
			desiredOn = readState(sw);
			attempt = 0;
			cooldownUntil = 0;
			cardDirty = false;
			cyclePresses = 0;
		}, 120);
	}
	function debugCleanScreen() {
		const cand = cached && cached.sw.isConnected ? cached : ensureCandidate();
		const el = cand?.sw ?? null;
		const sig = layoutSig();
		const quad = (s) => s ? `${s[0]}x${s[1]}+${s[2]}+${s[3]}` : "null";
		const text = [
			`enabled=${config.enabled && config.video.autoClean === true} desired=${desiredOn} aria=${el ? readState(el) ? "on" : "off" : "n/a"}`,
			`picked label=${cand ? box(cand.label).join(",") : "-"} sw=${el ? box(el).join(",") : "-"} aria=${el?.getAttribute("aria-checked") ?? "-"} class=${String(el?.className ?? "").slice(0, 44)}`,
			`sig=${quad(sig)} (诊断用，不参与判断；开控制台会改变它)`,
			`presses=${presses} attempt=${attempt} result=${lastResult} cooling=${Date.now() < cooldownUntil} key="${videoKey()}"`,
			`card="${cardKey}" dirty=${cardDirty} cycle=${cyclePresses} lastCycle=${lastCycleAt ? `${Math.round((Date.now() - lastCycleAt) / 1e3)}s ago` : "never"}`,
			`recent ${notes.slice(-6).map((n) => `${Math.round(n.at / 1e3)}s:${n.result}/${n.state ? "on" : "off"}/a${n.attempt}`).join(" ")}`
		].join("\n");
		console.log(text);
		return text;
	}
	function box(el) {
		const r = el.getBoundingClientRect();
		return [
			Math.round(r.left),
			Math.round(r.top),
			Math.round(r.width),
			Math.round(r.height)
		];
	}
	function probeClearScreen() {
		const list = scanCandidates();
		if (!list.length) return ["<no 清屏 label found>"];
		const picked = findCandidate();
		return list.map((c, index) => {
			const mark = picked && c.sw === picked.sw ? "*" : " ";
			const aria = c.sw.getAttribute("aria-checked") ?? c.sw.getAttribute("aria-pressed") ?? "-";
			return `${mark}#${index} shown=${c.shown ? "Y" : "n"} inView=${c.inView ? "Y" : "n"} near=${Math.round(c.near)} card=${c.sameCard ? "Y" : "n"} label=${box(c.label).join(",")} sw=${box(c.sw).join(",")} aria=${aria} accent=${accentScore(c.sw)} on=${readState(c.sw) ? "Y" : "n"} tag=${c.sw.tagName.toLowerCase()}`;
		});
	}
	function retryCleanScreen() {
		desiredOn = true;
		attempt = 0;
		cooldownUntil = 0;
		lastPressAt = 0;
		userClickAt = 0;
		cached = null;
		cachedKey = "";
		lastScanAt = 0;
		cardDirty = true;
		cyclePresses = 0;
		lastCycleAt = 0;
		evaluate();
	}
	function startCleanScreenEngine() {
		if (!isFeedHost() || started) return;
		started = true;
		schedule();
		document.addEventListener("click", onAnyClick, true);
		window.addEventListener("pointermove", onMove, {
			capture: true,
			passive: true
		});
		window.addEventListener("wheel", kick, {
			capture: true,
			passive: true
		});
		window.addEventListener("keydown", kick, { capture: true });
		window.addEventListener("scroll", kick, {
			capture: true,
			passive: true
		});
		(0, vue.watch)(() => [config.enabled, config.video.autoClean], () => {
			if (config.enabled && config.video.autoClean === true) {
				desiredOn = true;
				attempt = 0;
				cooldownUntil = 0;
				cached = null;
				cachedKey = "";
				lastScanAt = 0;
				schedule();
				return;
			}
			if (timer !== void 0) {
				window.clearInterval(timer);
				timer = void 0;
			}
		});
	}
	var engineFailures = [];
	function start(name, run) {
		try {
			run();
		} catch (error) {
			const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
			engineFailures.push({
				engine: name,
				message
			});
			console.error(`[fuck-douyin] ${name} 启动失败 →`, error);
		}
	}
	function startFeatures() {
		start("skip", startSkipEngine);
		start("quality", startQualityEngine);
		start("videoActions", startVideoActionsEngine);
		start("cleanScreen", startCleanScreenEngine);
		start("live", startLiveEngine);
	}
	var _hoisted_1$1 = { class: "head" };
	var _hoisted_2 = { class: "brand" };
	var _hoisted_3 = { class: "titles" };
	var _hoisted_4 = { class: "sub" };
	var _hoisted_5 = { class: "master-text" };
	var _hoisted_6 = { class: "master-hint" };
	var _hoisted_7 = ["onClick"];
	var _hoisted_8 = { class: "count" };
	var _hoisted_9 = { class: "body" };
	var _hoisted_10 = { class: "foot" };
	var _hoisted_11 = { class: "foot-right" };
	var _hoisted_12 = { class: "ver" };
	var ConfigPanel_default = _plugin_vue_export_helper_default((0, vue.defineComponent)({
		__name: "ConfigPanel",
		emits: ["close"],
		setup(__props) {
			const active = (0, vue.ref)("video");
			const activeGroup = (0, vue.computed)(() => SCHEMA.find((g) => g.id === active.value));
			const copied = (0, vue.ref)(false);
			async function copyDiagnostics() {
				const payload = {
					version: BUILD_VERSION,
					url: location.href,
					viewport: [window.innerWidth, window.innerHeight],
					config: JSON.parse(JSON.stringify(config)),
					errors: engineFailures,
					quality: debugQuality(),
					skip: debugSkip()
				};
				const text = JSON.stringify(payload, null, 1);
				try {
					await navigator.clipboard.writeText(text);
				} catch {
					const area = document.createElement("textarea");
					area.value = text;
					area.style.position = "fixed";
					area.style.opacity = "0";
					document.body.appendChild(area);
					area.select();
					document.execCommand("copy");
					area.remove();
				}
				copied.value = true;
				window.setTimeout(() => {
					copied.value = false;
				}, 1600);
			}
			return (_ctx, _cache) => {
				return (0, vue.openBlock)(), (0, vue.createElementBlock)("div", { class: (0, vue.normalizeClass)(["panel", { off: !(0, vue.unref)(config).enabled }]) }, [
					(0, vue.createElementVNode)("header", _hoisted_1$1, [(0, vue.createElementVNode)("div", _hoisted_2, [_cache[4] || (_cache[4] = (0, vue.createElementVNode)("span", {
						class: "mark",
						"aria-hidden": "true"
					}, "净", -1)), (0, vue.createElementVNode)("div", _hoisted_3, [_cache[3] || (_cache[3] = (0, vue.createElementVNode)("div", { class: "title" }, "抖音净化 · 自改", -1)), (0, vue.createElementVNode)("div", _hoisted_4, (0, vue.toDisplayString)(activeGroup.value.subtitle), 1)])]), (0, vue.createElementVNode)("button", {
						class: "close",
						type: "button",
						"aria-label": "关闭",
						onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("close"))
					}, [(0, vue.createVNode)(FdIcon_default, {
						name: "RiCloseLine",
						size: 18
					})])]),
					(0, vue.createElementVNode)("div", { class: (0, vue.normalizeClass)(["master", { on: (0, vue.unref)(config).enabled }]) }, [(0, vue.createElementVNode)("div", _hoisted_5, [_cache[5] || (_cache[5] = (0, vue.createElementVNode)("span", { class: "master-label" }, "总开关", -1)), (0, vue.createElementVNode)("span", _hoisted_6, (0, vue.toDisplayString)((0, vue.unref)(config).enabled ? "功能已启用" : "已全部暂停"), 1)]), (0, vue.createVNode)(FdSwitch_default, {
						modelValue: (0, vue.unref)(config).enabled,
						"onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => (0, vue.unref)(config).enabled = $event)
					}, null, 8, ["modelValue"])], 2),
					(0, vue.createElementVNode)("nav", {
						class: "tabs",
						style: (0, vue.normalizeStyle)({ "--idx": active.value === "video" ? 0 : 1 })
					}, [_cache[6] || (_cache[6] = (0, vue.createElementVNode)("span", {
						class: "indicator",
						"aria-hidden": "true"
					}, null, -1)), ((0, vue.openBlock)(true), (0, vue.createElementBlock)(vue.Fragment, null, (0, vue.renderList)((0, vue.unref)(SCHEMA), (g) => {
						return (0, vue.openBlock)(), (0, vue.createElementBlock)("button", {
							key: g.id,
							type: "button",
							class: (0, vue.normalizeClass)(["tab", { active: active.value === g.id }]),
							onClick: ($event) => active.value = g.id
						}, [
							(0, vue.createVNode)(FdIcon_default, {
								name: g.icon,
								size: 16
							}, null, 8, ["name"]),
							(0, vue.createElementVNode)("span", null, (0, vue.toDisplayString)(g.title), 1),
							(0, vue.createElementVNode)("span", _hoisted_8, (0, vue.toDisplayString)((0, vue.unref)(activeCount)(g.id)), 1)
						], 10, _hoisted_7);
					}), 128))], 4),
					(0, vue.createElementVNode)("div", _hoisted_9, [(0, vue.createVNode)(vue.Transition, {
						name: "swap",
						mode: "out-in"
					}, {
						default: (0, vue.withCtx)(() => [((0, vue.openBlock)(), (0, vue.createElementBlock)("div", {
							key: active.value,
							class: "list"
						}, [((0, vue.openBlock)(true), (0, vue.createElementBlock)(vue.Fragment, null, (0, vue.renderList)(activeGroup.value.items, (item) => {
							return (0, vue.openBlock)(), (0, vue.createBlock)(ToggleRow_default, {
								key: item.key,
								item,
								modelValue: (0, vue.unref)(config)[active.value][item.key],
								"onUpdate:modelValue": ($event) => (0, vue.unref)(config)[active.value][item.key] = $event,
								disabled: !(0, vue.unref)(config).enabled || item.disabled
							}, null, 8, [
								"item",
								"modelValue",
								"onUpdate:modelValue",
								"disabled"
							]);
						}), 128))]))]),
						_: 1
					})]),
					(0, vue.createElementVNode)("footer", _hoisted_10, [(0, vue.createElementVNode)("button", {
						class: "reset",
						type: "button",
						onClick: _cache[2] || (_cache[2] = (...args) => (0, vue.unref)(resetConfig) && (0, vue.unref)(resetConfig)(...args))
					}, [(0, vue.createVNode)(FdIcon_default, {
						name: "RiRefreshLine",
						size: 14
					}), _cache[7] || (_cache[7] = (0, vue.createElementVNode)("span", null, "恢复默认", -1))]), (0, vue.createElementVNode)("div", _hoisted_11, [(0, vue.createElementVNode)("button", {
						class: "diag",
						type: "button",
						onClick: copyDiagnostics
					}, (0, vue.toDisplayString)(copied.value ? "已复制" : "复制诊断"), 1), (0, vue.createElementVNode)("span", _hoisted_12, "v" + (0, vue.toDisplayString)((0, vue.unref)(BUILD_VERSION)), 1)])])
				], 2);
			};
		}
	}), [["__scopeId", "data-v-f40a3772"]]);
	var KEY = "fd_fab_pos";
	var SIZE = 40;
	var MARGIN = 16;
	var DEFAULT_GAP = 22;
	var DRAG_THRESHOLD = 4;
	function useDraggable() {
		const pos = (0, vue.reactive)({
			x: 0,
			y: 0
		});
		const vw = (0, vue.ref)(1280);
		const vh = (0, vue.ref)(720);
		const dragging = (0, vue.ref)(false);
		const ready = (0, vue.ref)(false);
		let origin = {
			px: 0,
			py: 0,
			x: 0,
			y: 0
		};
		let moved = false;
		function clamp() {
			const maxX = Math.max(MARGIN, vw.value - SIZE - MARGIN);
			const maxY = Math.max(MARGIN, vh.value - SIZE - MARGIN);
			pos.x = Math.min(Math.max(MARGIN, pos.x), maxX);
			pos.y = Math.min(Math.max(MARGIN, pos.y), maxY);
		}
		function syncViewport() {
			vw.value = window.innerWidth;
			vh.value = window.innerHeight;
			clamp();
		}
		function onMove(e) {
			const dx = e.clientX - origin.px;
			const dy = e.clientY - origin.py;
			if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) moved = true;
			pos.x = origin.x + dx;
			pos.y = origin.y + dy;
			clamp();
		}
		function onUp() {
			dragging.value = false;
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
			window.removeEventListener("pointercancel", onUp);
			if (moved) saveValue(KEY, {
				x: pos.x,
				y: pos.y
			});
		}
		function onPointerDown(e) {
			if (e.button !== 0) return;
			dragging.value = true;
			moved = false;
			origin = {
				px: e.clientX,
				py: e.clientY,
				x: pos.x,
				y: pos.y
			};
			window.addEventListener("pointermove", onMove);
			window.addEventListener("pointerup", onUp);
			window.addEventListener("pointercancel", onUp);
		}
		function wasDragged() {
			return moved;
		}
		const placement = (0, vue.computed)(() => ({
			vertical: pos.y + SIZE / 2 > vh.value / 2 ? "up" : "down",
			horizontal: pos.x + SIZE / 2 > vw.value / 2 ? "right" : "left"
		}));
		(0, vue.onMounted)(() => {
			vw.value = window.innerWidth;
			vh.value = window.innerHeight;
			const saved = loadValue(KEY, null);
			if (saved && typeof saved.x === "number" && typeof saved.y === "number") {
				pos.x = saved.x;
				pos.y = saved.y;
			} else {
				pos.x = vw.value - SIZE - DEFAULT_GAP;
				pos.y = vh.value - SIZE - DEFAULT_GAP;
			}
			clamp();
			ready.value = true;
			window.addEventListener("resize", syncViewport);
		});
		(0, vue.onBeforeUnmount)(() => {
			window.removeEventListener("resize", syncViewport);
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
			window.removeEventListener("pointercancel", onUp);
		});
		return {
			pos,
			dragging,
			ready,
			placement,
			onPointerDown,
			wasDragged
		};
	}
	var _hoisted_1 = { class: "fd-root" };
	var App_default = _plugin_vue_export_helper_default((0, vue.defineComponent)({
		__name: "App",
		setup(__props) {
			const open = (0, vue.ref)(false);
			const { pos, dragging, ready, placement, onPointerDown, wasDragged } = useDraggable();
			function onTap() {
				if (wasDragged()) return;
				open.value = !open.value;
			}
			return (_ctx, _cache) => {
				return (0, vue.openBlock)(), (0, vue.createElementBlock)("div", _hoisted_1, [(0, vue.withDirectives)((0, vue.createElementVNode)("div", {
					class: (0, vue.normalizeClass)(["dock", [
						(0, vue.unref)(placement).vertical,
						(0, vue.unref)(placement).horizontal,
						{ dragging: (0, vue.unref)(dragging) }
					]]),
					style: (0, vue.normalizeStyle)({
						left: (0, vue.unref)(pos).x + "px",
						top: (0, vue.unref)(pos).y + "px"
					})
				}, [(0, vue.createVNode)(vue.Transition, { name: "panel" }, {
					default: (0, vue.withCtx)(() => [open.value ? ((0, vue.openBlock)(), (0, vue.createBlock)(ConfigPanel_default, {
						key: 0,
						class: "panel-slot",
						onClose: _cache[0] || (_cache[0] = ($event) => open.value = false)
					})) : (0, vue.createCommentVNode)("", true)]),
					_: 1
				}), (0, vue.createVNode)(FloatButton_default, {
					class: "fab-slot",
					open: open.value,
					dragging: (0, vue.unref)(dragging),
					onPointerdown: (0, vue.unref)(onPointerDown),
					onToggle: onTap
				}, null, 8, [
					"open",
					"dragging",
					"onPointerdown"
				])], 6), [[vue.vShow, (0, vue.unref)(ready)]])]);
			};
		}
	}), [["__scopeId", "data-v-d88c985d"]]);
	var debugBridge = {
		version: BUILD_VERSION,
		quality: debugQuality,
		qualityTry: forceQualityAttempt,
		skip: debugSkip,
		skipScan: forceSkipScan,
		clean: debugCleanScreen,
		cleanRetry: retryCleanScreen,
		cleanProbe: probeClearScreen,
		config,
		get errors() {
			return engineFailures;
		}
	};
	function publishBridge() {
		const target = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
		if (target.__fd) {
			console.warn("%c[fuck-douyin]%c 检测到已有一份在运行，本份自动退出（请检查是否重复安装）", "color:#fe2c55;font-weight:bold", "color:inherit");
			return false;
		}
		target.__fd = debugBridge;
		console.info("%c[fuck-douyin]%c 自改版已加载 · 诊断：__fd.quality() / __fd.skip()", "color:#fe2c55;font-weight:bold", "color:inherit");
		return true;
	}
	function boot() {
		const HOST_ID = "fd-root-box";
		const host = document.createElement("div");
		host.id = HOST_ID;
		let observedBody = null;
		function attachHost() {
			if (!document.body) return false;
			const existing = document.getElementById(HOST_ID);
			if (existing === host) return true;
			if (existing) existing.remove();
			document.body.appendChild(host);
			return true;
		}
		const bodyObserver = new MutationObserver(() => {
			attachHost();
		});
		function observeCurrentBody() {
			if (document.body === observedBody) return;
			bodyObserver.disconnect();
			observedBody = document.body;
			if (observedBody) bodyObserver.observe(observedBody, { childList: true });
		}
		function ensureHost() {
			if (attachHost()) observeCurrentBody();
		}
		function mountWhenBodyReady() {
			if (attachHost()) {
				observeCurrentBody();
				return;
			}
			window.addEventListener("DOMContentLoaded", () => {
				ensureHost();
			}, { once: true });
		}
		mountWhenBodyReady();
		try {
			(0, vue.createApp)(App_default).mount(host);
		} catch (error) {
			console.error("[fuck-douyin] 面板挂载失败 →", error);
		}
		startFeatures();
		new MutationObserver(() => {
			ensureHost();
		}).observe(document.documentElement, { childList: true });
	}
	if (publishBridge()) boot();
})(Vue);
