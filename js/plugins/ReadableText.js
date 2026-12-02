/*:
 * @plugindesc v1.0.0 可阅读文本弹窗
 * @author SHIAN
 *
 * @help
 *==========================================================================
 * 【关于该插件】
 * 原版 MV 没有“上下滚动阅读文本类道具”的功能。
 * MV 中“显示滚动文字”事件指令是类似电影报幕一样自动滚动的字幕，但玩家无法自行翻阅。
 * 除了事件文本外，一类较为常见的做法是图片文本，但优缺点同样显而易见：优点是可以把图片精修成做旧等效果，有美术力能一飞冲天；缺点同样来源于此，一张张P图实在太麻烦了，也不好改动，还占内存，对于我这样不会画画又懒惰的人来说实在有些折磨。
 * 于是我搞出来这个插件，它提供了一个可上下滑动阅读的独立文本弹窗，你可以不限字数地把自己的文本道具（如日记、员工档案）写入 txt 中，通过使用本插件在你的 RPG 中以弹窗形式打开。
 * 这会更加优雅与高效。
 * 
 * 【使用方法】
 * 该插件的使用方法非常简单：
 * 
 * 1）准备你的文本，文本文件格式如下：
 * ===============================
 *     ＠title: （你的标题）
 *     ＠author: （此文本的作者，如果有）
 *     （空一行）
 *     （你的正文）
 * ===============================
 * 注：示例里的全角＠是为了排版，实际书写请务必使用英文半角；
 *     如你的文本不需要标题与作者，可任意删去头两行；
 *     一个换行为一段，空行将表现为段间留白；
 *     支持 MV 的转义：\C[n] 换色（使用该插件时将自动使用“墨色配色表”）、\I[n] 图标、\V[n] 变量、\N[n] 角色名、\{ 与 \} 放大/缩小字号。
 *     
 * 
 * 2）把该 txt 文件放进你的 RPG 工程下的.../data/readable/ 目录（你大概率没有这个文件夹，需要新建。注意 UTF-8 编码）。
 *    文件路径示例：data/readable/（你的txt文件名）.txt
 *
 * 
 * 3.1 以道具形式打开
 *    道具的“范围”选“无”，“使用场合”选“仅菜单”。
 *    在道具“备注”中写上：<book:（你的txt文件名，注意不带“.txt”）>
 *    这样一来玩家在菜单内使用该道具，就会弹出文本阅读窗口。
 * 
 * 
 * 3.2 以事件形式打开
 *    插件命令：  ReadableText open （你的文件名，无.txt）
 *    脚本：      ReadableText.open('（你的文件名，无.txt）')
 *    关闭：      ReadableText.close()
 *    关闭后事件将正常行进，不受影响。
 * 
 *
 * 【弹窗默认关闭方式】
 *   点击纸张外面 / 鼠标右键 / ESC / 手柄取消键。
 *
 * 【打包时注意】
 *   文本是通过 XMLHttpRequest 读取的，必须走 http(s) 或 NW.js 环境。
 *   MV 的“测试游戏”和正式打包的 exe 与网页均可，但直接双击 index.html 不行。
 *   打包时保留 data/readable/ 目录即可，但请注意，你的文本文件不会被加密。
 * 
 * 【发布日期】
 * v1.0.0 2026-12-02
 *
 * @param Text Folder
 * @desc 文本文件目录（相对 www）。结尾的 / 可写可不写。
 * @default data/readable/
 *
 * @param Paper Image
 * @desc 选填：img/pictures 下的纸张图片名（不带扩展名）。留空则使用插件自绘的纸页。
 * @default
 *
 * @param Page Max Width
 * @desc 纸张最大宽度（像素）。实际尺寸会按屏幕大小自动缩小。
 * @default 440
 *
 * @param Page Max Height
 * @desc 纸张最大高度（像素）。
 * @default 600
 *
 * @param Body Font Size
 * @desc 正文字号
 * @default 24
 *
 * @param Title Font Size
 * @desc 标题字号
 * @default 26
 *
 * @param Line Gap
 * @desc 行距（在字号之外额外增加的像素）
 * @default 8
 *
 * @param Indent Characters
 * @desc 每段首行缩进的字符数。0为不缩进，常规中文语境建议填2。
 * @default 0
 *
 * @param Ink Color
 * @desc 标题颜色(六位不带透明度)
 * @default #060606
 *
 * @param Paper Color
 * @desc 纸张底色(六位不带透明度)
 * @default #ffffff
 *
 * @param Text Colors
 * @desc \C[n]所使用的墨色配色表，英文逗号分隔。第0个为默认正文字体色(六位不带透明度)
 * @default #060606,#7a2f2a,#2f4a6b,#3d5c3a,#6a4a83,#8a6524,#55504a,#8b8377
 *
 * @param Footer Hint
 * @desc 页面底部的操作提示，留空则不显示提示。
 * @default ↑↓滚动/拖动页面 · 点击页面外或右键关闭
 */

(function() {
    'use strict';

    var PLUGIN_NAME = 'ReadableText';
    var params = PluginManager.parameters(PLUGIN_NAME);

    //-------------------------------------------------------------------------
    // 参数

    function paramString(name, def) {
        var value = params[name];
        return (value === undefined || value === null || value === '') ? def : String(value);
    }

    function paramNumber(name, def) {
        var raw = params[name];
        if (raw === undefined || raw === null || String(raw).replace(/\s+/g, '') === '') {
            return def;
        }
        var value = Number(raw);
        return isFinite(value) ? value : def;
    }

    function parseColors(value) {
        var list = String(value || '').split(',');
        var result = [];
        for (var i = 0; i < list.length; i++) {
            var color = list[i].replace(/^\s+|\s+$/g, '');
            if (/^#?[0-9a-fA-F]{6}$/.test(color)) {
                result.push(color.charAt(0) === '#' ? color : '#' + color);
            }
        }
        return result;
    }

    function normalizeColor(value, fallback) {
        var text = String(value || '');
        return /^#[0-9a-fA-F]{6}$/.test(text) ? text : fallback;
    }

    var CONFIG = {
        folder: paramString('Text Folder', 'data/readable/'),
        paperImage: paramString('Paper Image', ''),
        pageWidth: clamp(paramNumber('Page Max Width', 440), 320, 1600),
        pageHeight: clamp(paramNumber('Page Max Height', 600), 240, 1200),
        bodySize: clamp(paramNumber('Body Font Size', 24), 12, 48),
        titleSize: clamp(paramNumber('Title Font Size', 26), 16, 72),
        lineGap: clamp(paramNumber('Line Gap', 8), 0, 40),
        indent: clamp(paramNumber('Indent Characters', 0), 0, 8),
        ink: normalizeColor(paramString('Ink Color', '#060606'), '#060606'),
        paper: normalizeColor(paramString('Paper Color', '#ffffff'), '#ffffff'),
        colors: parseColors(params['Text Colors']),
        hint: params['Footer Hint'] === undefined || params['Footer Hint'] === null
            ? '↑↓滚动/拖动页面 · 点击页面外或右键关闭'
            : String(params['Footer Hint'])
    };

    if (CONFIG.colors.length === 0) {
        CONFIG.colors = ['#060606', '#7a2f2a', '#2f4a6b', '#3d5c3a', '#6a4a83', '#8a6524'];
    }
    if (CONFIG.folder.charAt(CONFIG.folder.length - 1) !== '/') {
        CONFIG.folder += '/';
    }

    //-------------------------------------------------------------------------
    // 工具

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function trim(value) {
        return String(value).replace(/^\s+|\s+$/g, '');
    }

    /** 把 #rrggbb 调亮或调暗，factor > 1 变亮 */
    function shade(color, factor) {
        var match = /^#?([0-9a-fA-F]{6})$/.exec(color);
        if (!match) {
            return color;
        }
        var value = parseInt(match[1], 16);
        var r = clamp(Math.round(((value >> 16) & 255) * factor), 0, 255);
        var g = clamp(Math.round(((value >> 8) & 255) * factor), 0, 255);
        var b = clamp(Math.round((value & 255) * factor), 0, 255);
        return 'rgb(' + r + ',' + g + ',' + b + ')';
    }

    /** 这些标点不应该出现在行首，实在放不下时允许略微超出行宽 */
    var NO_LINE_START = '，。、；：？！）】》」』〕〉…—～·%”’,.;:?!)]}';

    //-------------------------------------------------------------------------
    // ReadableText 主体

    var RT = {};

    RT.config = CONFIG;
    RT.pending = null;
    RT._cache = {};

    RT.paletteColor = function(index) {
        var list = CONFIG.colors;
        var i = Math.floor(Number(index));
        if (!isFinite(i) || i < 0) {
            i = 0;
        }
        return list[i % list.length] || CONFIG.ink;
    };

    /** 去掉 MV 的颜色/图标转义，用于道具名当标题的情况 */
    RT.plainText = function(text) {
        return String(text || '').replace(/\\[A-Za-z]+(\[\d+\])?/g, '').replace(/\\/g, '');
    };

    RT.rawPath = function(key) {
        return CONFIG.folder + String(key).replace(/^\/+/, '') + '.txt';
    };

    RT.textPath = function(key) {
        return encodeURI(RT.rawPath(key));
    };

    RT.decode = function(buffer) {
        var bytes = new Uint8Array(buffer);
        try {
            if (window.TextDecoder) {
                return new TextDecoder('utf-8').decode(bytes);
            }
        } catch (e) {
            // 继续走兜底解码
        }
        var text = '';
        for (var i = 0; i < bytes.length; i++) {
            text += String.fromCharCode(bytes[i]);
        }
        try {
            return decodeURIComponent(escape(text));
        } catch (e2) {
            return text;
        }
    };

    RT.parseText = function(raw, fallbackTitle) {
        var text = String(raw || '')
            .replace(/^\uFEFF/, '')
            .replace(/\r\n?/g, '\n')
            .replace(/\t/g, '    ');

        var title = fallbackTitle || '';
        var author = '';
        var lines = text.split('\n');
        var index = 0;

        while (index < lines.length) {
            var match = /^\s*@(title|author|by|subtitle)\s*:\s*(.*)$/i.exec(lines[index]);
            if (!match) {
                break;
            }
            var key = match[1].toLowerCase();
            var value = trim(match[2]);
            if (key === 'title' || key === 'subtitle') {
                title = value;
            } else {
                author = value;
            }
            index++;
        }
        while (index < lines.length && trim(lines[index]) === '') {
            index++;
        }
        return {
            title: title,
            author: author,
            body: lines.slice(index).join('\n').replace(/[\s\u3000]+$/, '')
        };
    };

    RT.load = function(key, callback) {
        key = trim(key || '');
        if (!key) {
            callback(null, 'empty key');
            return;
        }
        if (Object.prototype.hasOwnProperty.call(RT._cache, key)) {
            callback(RT._cache[key], null);
            return;
        }
        var xhr = new XMLHttpRequest();
        xhr.open('GET', RT.textPath(key), true);
        xhr.responseType = 'arraybuffer';
        xhr.onload = function() {
            var ok = (xhr.status >= 200 && xhr.status < 400) ||
                     (xhr.status === 0 && !!xhr.response);
            if (!ok || !xhr.response) {
                callback(null, 'HTTP ' + xhr.status);
                return;
            }
            var text = RT.decode(xhr.response);
            RT._cache[key] = text;
            callback(text, null);
        };
        xhr.onerror = function() {
            callback(null, 'network error');
        };
        xhr.send();
    };

    RT.clearCache = function() {
        RT._cache = {};
    };

    RT.itemKey = function(item) {
        if (!item || !item.meta) {
            return '';
        }
        var value = item.meta.book || item.meta.Book || item.meta.readable || item.meta.readtext;
        return value ? trim(value) : '';
    };

    RT.open = function(key, options) {
        if (!key) {
            return false;
        }
        if (SceneManager.isSceneChanging && SceneManager.isSceneChanging()) {
            return false;
        }
        if (SceneManager._scene instanceof Scene_ReadableText) {
            return false;
        }
        RT.pending = { key: trim(key), options: options || {} };
        SceneManager.push(Scene_ReadableText);
        return true;
    };

    RT.close = function() {
        if (SceneManager._scene instanceof Scene_ReadableText) {
            SceneManager._scene.close();
        }
    };

    //-------------------------------------------------------------------------
    // 纸张位图

    var PAPER_PAD = 26;

    function roundRectPath(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    RT.createPaperBitmap = function(width, height) {
        var bmp = new Bitmap(width + PAPER_PAD * 2, height + PAPER_PAD * 2);
        var ctx = bmp.context;
        var x = PAPER_PAD;
        var y = PAPER_PAD;

        // 投影
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 8;
        roundRectPath(ctx, x, y, width, height, 6);
        ctx.fillStyle = CONFIG.paper;
        ctx.fill();
        ctx.restore();

        // 纸面
        ctx.save();
        roundRectPath(ctx, x, y, width, height, 6);
        ctx.clip();

        var gradient = ctx.createLinearGradient(x, y, x, y + height);
        gradient.addColorStop(0, shade(CONFIG.paper, 1.04));
        gradient.addColorStop(0.55, CONFIG.paper);
        gradient.addColorStop(1, shade(CONFIG.paper, 0.95));
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, width, height);

        // 纤维噪点
        var count = Math.floor(width * height / 900);
        for (var i = 0; i < count; i++) {
            var fx = x + Math.random() * width;
            var fy = y + Math.random() * height;
            var alpha = 0.012 + Math.random() * 0.03;
            ctx.fillStyle = Math.random() < 0.5
                ? 'rgba(120, 95, 60, ' + alpha + ')'
                : 'rgba(255, 250, 235, ' + alpha + ')';
            ctx.fillRect(fx, fy, 1 + Math.random() * 2, 1);
        }

        // 四周轻微压暗
        var radius = Math.max(width, height) * 0.72;
        var vignette = ctx.createRadialGradient(
            x + width / 2, y + height / 2, Math.min(width, height) * 0.25,
            x + width / 2, y + height / 2, radius
        );
        vignette.addColorStop(0, 'rgba(120, 90, 50, 0)');
        vignette.addColorStop(1, 'rgba(120, 90, 50, 0.10)');
        ctx.fillStyle = vignette;
        ctx.fillRect(x, y, width, height);
        ctx.restore();

        // 不画边框线，只靠投影和纸色区分纸张边界
        if (bmp._setDirty) {
            bmp._setDirty();
        }
        return bmp;
    };

    //-------------------------------------------------------------------------
    // Window_ReadableText

    function Window_ReadableText() {
        this.initialize.apply(this, arguments);
    }

    Window_ReadableText.prototype = Object.create(Window_Base.prototype);
    Window_ReadableText.prototype.constructor = Window_ReadableText;

    Window_ReadableText.prototype.initialize = function(x, y, width, height) {
        Window_Base.prototype.initialize.call(this, x, y, width, height);
        this.opacity = 0;              // 隐藏窗口皮肤，只留文字，露出下面的纸
        this.openness = 255;
        this._title = '';
        this._author = '';
        this._body = '';
        this._atoms = [];
        this._totalHeight = 0;
        this._scrollY = 0;
        this._state = 'loading';
        this._message = '载入中…';
        this._measureCache = {};
        this._metrics = { header: 0, body: 0, footer: 0 };
        this.refreshMetrics();
        this.drawAll();
    };

    Window_ReadableText.prototype.isReady = function() {
        return this._state === 'ready';
    };

    Window_ReadableText.prototype.standardPadding = function() {
        return 10;
    };

    Window_ReadableText.prototype.bodyWidth = function() {
        return Math.max(80, this.contentsWidth() - 14);
    };

    Window_ReadableText.prototype.bodyHeight = function() {
        return this._metrics.body;
    };

    Window_ReadableText.prototype.pageHeight = function() {
        return Math.max(40, this._metrics.body - 20);
    };

    Window_ReadableText.prototype.maxScroll = function() {
        return Math.max(0, Math.round(this._totalHeight - this._metrics.body));
    };

    Window_ReadableText.prototype.refreshMetrics = function() {
        var width = this.contentsWidth();
        var height = this.contentsHeight();
        var header = 0;
        if (this._state === 'ready') {
            if (this._title) {
                header += Math.round(CONFIG.titleSize * 1.3);
            }
            if (this._author) {
                header += 16;
            }
            if (header > 0) {
                header += 10;
            }
        }
        var footer = (this._state === 'ready') ? 18 : 0;
        this._metrics = {
            header: header,
            body: Math.max(40, height - header - footer),
            footer: footer,
            width: width
        };
    };

    Window_ReadableText.prototype.setText = function(raw, fallbackTitle) {
        var parsed = RT.parseText(raw, fallbackTitle);
        this._title = parsed.title;
        this._author = parsed.author;
        this._body = parsed.body;
        this._state = 'ready';
        this._scrollY = 0;
        this.refreshMetrics();
        this.layout();
        this.drawAll();
    };

    Window_ReadableText.prototype.setError = function(message) {
        this._state = 'error';
        this._message = String(message || '读取失败');
        this._atoms = [];
        this._totalHeight = 0;
        this.refreshMetrics();
        this.drawAll();
    };

    Window_ReadableText.prototype.charWidth = function(ch, size) {
        var key = size + ':' + ch;
        if (this._measureCache[key] === undefined) {
            this.contents.fontSize = size;
            this._measureCache[key] = this.contents.measureTextWidth(ch);
        }
        return this._measureCache[key];
    };

    /**
     * 把正文排成一行行的"字块"。每个字块记录绝对坐标、字号、颜色，
     * 滚动时只重画可见字块，因此几万字的长文本也不会卡。
     */
    Window_ReadableText.prototype.layout = function() {
        var atoms = [];
        var maxWidth = this.bodyWidth();
        var base = CONFIG.bodySize;
        var gap = CONFIG.lineGap;
        var indent = Math.round(CONFIG.indent * base);
        var y = 0;
        var x = 0;
        var lineStart = 0;
        var lineMax = base;

        function endLine() {
            var lineHeight = lineMax + gap;
            for (var k = lineStart; k < atoms.length; k++) {
                atoms[k].h = lineHeight;
            }
            y += lineHeight;
            x = 0;
            lineStart = atoms.length;
            lineMax = base;
        }

        function addAtom(atom) {
            if (atoms.length > lineStart && x + atom.w > maxWidth &&
                    (!atom.keep || x > maxWidth)) {
                endLine();
            }
            atom.x = x;
            atom.y = y;
            atom.h = 0;
            atoms.push(atom);
            x += atom.w;
            if (atom.size > lineMax) {
                lineMax = atom.size;
            }
        }

        var lines = this._body.split('\n');
        for (var i = 0; i < lines.length; i++) {
            var source = lines[i];
            if (trim(source) === '') {
                y += Math.round(base * 0.6);
                continue;
            }

            x = indent;
            lineStart = atoms.length;
            lineMax = base;

            var text = this.convertEscapeCharacters(source);
            var state = { index: 0, text: text };
            var style = { color: 0, size: base };

            while (state.index < state.text.length) {
                var ch = state.text.charAt(state.index);

                if (ch === '\x1b') {
                    var code = this.obtainEscapeCode(state);
                    if (code === 'C') {
                        var colorIndex = this.obtainEscapeParam(state);
                        style.color = (colorIndex === '' ? 0 : colorIndex);
                    } else if (code === 'I') {
                        var iconIndex = this.obtainEscapeParam(state);
                        if (iconIndex !== '') {
                            addAtom({
                                icon: iconIndex,
                                ch: '',
                                w: 36,
                                size: base,
                                color: style.color,
                                keep: false
                            });
                        }
                    } else if (code === '{') {
                        style.size += 12;
                    } else if (code === '}') {
                        style.size = Math.max(base, style.size - 12);
                    }
                    continue;
                }

                state.index++;
                if (ch === '\n' || ch === '\f') {
                    continue;
                }
                addAtom({
                    icon: -1,
                    ch: ch,
                    w: this.charWidth(ch, style.size),
                    size: style.size,
                    color: style.color,
                    keep: NO_LINE_START.indexOf(ch) >= 0
                });
            }

            if (atoms.length > lineStart) {
                endLine();
            }
        }

        this._atoms = atoms;
        this._totalHeight = Math.max(0, y);
    };

    Window_ReadableText.prototype.scrollBy = function(dy) {
        var value = clamp(this._scrollY + dy, 0, this.maxScroll());
        if (value !== this._scrollY) {
            this._scrollY = value;
            this.drawAll();
        }
    };

    Window_ReadableText.prototype.drawAll = function() {
        var contents = this.contents;
        contents.clear();
        contents.outlineColor = 'rgba(0, 0, 0, 0)';
        contents.outlineWidth = 0;
        contents.paintOpacity = 255;
        this.drawHeader();
        this.drawBody();
        this.drawFooter();
        this.drawScrollbar();
    };

    Window_ReadableText.prototype.drawHeader = function() {
        var contents = this.contents;
        var width = this.contentsWidth();
        var y = 0;

        if (this._state !== 'ready') {
            return;
        }
        if (this._title) {
            var titleHeight = Math.round(CONFIG.titleSize * 1.3);
            contents.fontSize = CONFIG.titleSize;
            contents.textColor = CONFIG.ink;
            contents.drawText(this._title, 0, y, width, titleHeight, 'center');
            y += titleHeight;
        }
        if (this._author) {
            contents.fontSize = 11;
            contents.textColor = RT.paletteColor(6);
            contents.drawText(this._author, 0, y, width, 16, 'center');
            y += 16;
        }
    };

    Window_ReadableText.prototype.drawBody = function() {
        if (this._state !== 'ready') {
            this.drawMessage();
            return;
        }

        var contents = this.contents;
        var top = this._metrics.header;
        var height = this._metrics.body;
        var offset = this._scrollY;
        var run = null;
        var ctx = contents.context;
        var clipped = false;

        // 用 canvas 裁剪，保证滚到边缘的行不会压到标题和底部提示
        if (ctx && ctx.save && ctx.rect && ctx.clip) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, top, this.contentsWidth(), height);
            ctx.clip();
            clipped = true;
        }

        function flushRun() {
            if (!run) {
                return;
            }
            contents.fontSize = run.size;
            contents.textColor = run.color;
            contents.drawText(run.text, run.x, top + run.y - offset, run.w + 8, run.h, 'left');
            run = null;
        }

        for (var i = 0; i < this._atoms.length; i++) {
            var atom = this._atoms[i];
            if (atom.y + atom.h < offset) {
                continue;
            }
            if (atom.y > offset + height) {
                break;
            }

            if (atom.icon >= 0) {
                flushRun();
                var iconY = top + atom.y + Math.round((atom.h - Window_Base._iconHeight) / 2) - offset;
                this.drawIcon(atom.icon, atom.x, iconY);
                continue;
            }

            var color = RT.paletteColor(atom.color);
            if (!run || run.color !== color || run.size !== atom.size ||
                    run.y !== atom.y || Math.abs(run.x + run.w - atom.x) > 0.6) {
                flushRun();
                run = {
                    text: atom.ch,
                    x: atom.x,
                    y: atom.y,
                    w: atom.w,
                    h: atom.h,
                    size: atom.size,
                    color: color
                };
            } else {
                run.text += atom.ch;
                run.w += atom.w;
            }
        }
        flushRun();
        if (clipped) {
            this.drawEdgeFades(ctx, top, height);
            ctx.restore();
        }
    };

    /** 上下边缘把文字"擦淡"，露出纸面，遮住被裁掉一半的行 */
    Window_ReadableText.prototype.drawEdgeFades = function(ctx, top, height) {
        if (CONFIG.paperImage || !ctx.createLinearGradient) {
            return;
        }
        var width = this.contentsWidth();
        var topFade = 6;
        var bottomFade = 24;
        var offset = this._scrollY;
        var atoms = this._atoms;
        var firstVisible = null;
        var lastVisible = null;
        var i;

        for (i = 0; i < atoms.length; i++) {
            if (atoms[i].y + atoms[i].h >= offset) {
                firstVisible = atoms[i];
                break;
            }
        }
        for (i = atoms.length - 1; i >= 0; i--) {
            if (atoms[i].y <= offset + height) {
                lastVisible = atoms[i];
                break;
            }
        }

        // 只有真的被切掉一半的行才擦淡；整行可见时保持完整
        var fadeTop = firstVisible && firstVisible.y < offset;
        var fadeBottom = lastVisible && lastVisible.y + lastVisible.h > offset + height;

        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';

        if (fadeTop) {
            var topGradient = ctx.createLinearGradient(0, top, 0, top + topFade);
            topGradient.addColorStop(0, 'rgba(0, 0, 0, 1)');
            topGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = topGradient;
            ctx.fillRect(0, top, width, topFade);
        }
        if (fadeBottom) {
            var bottomGradient = ctx.createLinearGradient(0, top + height - bottomFade, 0, top + height);
            bottomGradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
            bottomGradient.addColorStop(1, 'rgba(0, 0, 0, 1)');
            ctx.fillStyle = bottomGradient;
            ctx.fillRect(0, top + height - bottomFade, width, bottomFade);
        }
        ctx.restore();

        if (this.contents._setDirty) {
            this.contents._setDirty();
        }
    };

    Window_ReadableText.prototype.drawMessage = function() {
        var contents = this.contents;
        var width = this.contentsWidth();
        var lines = String(this._message).split('\n');
        var lineHeight = 24;
        var top = this._metrics.header + Math.max(0, (this._metrics.body - lines.length * lineHeight) / 2);
        for (var i = 0; i < lines.length; i++) {
            contents.fontSize = i === 0 ? 18 : 15;
            contents.textColor = this._state === 'error'
                ? RT.paletteColor(1)
                : 'rgba(80, 62, 40, 0.72)';
            contents.drawText(lines[i], 0, top + i * lineHeight, width, 22, 'center');
        }
    };

    Window_ReadableText.prototype.drawFooter = function() {
        if (this._state !== 'ready' || !CONFIG.hint) {
            return;
        }
        var contents = this.contents;
        var width = this.contentsWidth();
        var y = this.contentsHeight() - 12;
        contents.fontSize = 10;
        contents.textColor = 'rgba(80, 62, 40, 0.55)';
        contents.drawText(CONFIG.hint, 0, y, width, 12, 'center');
    };

    function drawTriangle(ctx, cx, cy, up, size, color) {
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        if (up) {
            ctx.moveTo(cx, cy - size);
            ctx.lineTo(cx - size, cy + size * 0.6);
            ctx.lineTo(cx + size, cy + size * 0.6);
        } else {
            ctx.moveTo(cx, cy + size);
            ctx.lineTo(cx - size, cy - size * 0.6);
            ctx.lineTo(cx + size, cy - size * 0.6);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    Window_ReadableText.prototype.drawScrollbar = function() {
        var maxScroll = this.maxScroll();
        if (this._state !== 'ready') {
            return;
        }
        var contents = this.contents;
        var top = this._metrics.header;
        var height = this._metrics.body;
        var x = this.contentsWidth() - 3;

        if (maxScroll > 0) {
            contents.fillRect(x, top, 2, height, 'rgba(80, 60, 35, 0.12)');
            var thumbHeight = Math.max(18, Math.round(height * height / this._totalHeight));
            var thumbY = top + Math.round((height - thumbHeight) * (this._scrollY / maxScroll));
            contents.fillRect(x, thumbY, 2, thumbHeight, 'rgba(80, 60, 35, 0.55)');
        }

        var ctx = contents.context;
        if (!ctx || !ctx.beginPath) {
            return;
        }
        var hintX = this.contentsWidth() - 9;
        var color = 'rgba(80, 60, 35, 0.45)';
        if (this._scrollY > 0) {
            drawTriangle(ctx, hintX, top + 8, true, 3, color);
        }
        if (this._scrollY < maxScroll) {
            drawTriangle(ctx, hintX, top + height - 8, false, 3, color);
        }
        if (contents._setDirty) {
            contents._setDirty();
        }
    };

    //-------------------------------------------------------------------------
    // Scene_ReadableText

    function Scene_ReadableText() {
        this.initialize.apply(this, arguments);
    }

    Scene_ReadableText.prototype = Object.create(Scene_Base.prototype);
    Scene_ReadableText.prototype.constructor = Scene_ReadableText;

    Scene_ReadableText.prototype.initialize = function() {
        Scene_Base.prototype.initialize.call(this);
        var pending = RT.pending || { key: '', options: {} };
        RT.pending = null;
        this._bookKey = pending.key;
        this._options = pending.options || {};
        this._window = null;
        this._alive = false;
        this._closing = false;
        this._ignoreFrames = 0;
        this._dragging = false;
        this._dragLastY = 0;
    };

    Scene_ReadableText.prototype.create = function() {
        this._alive = true;
        this._ignoreFrames = 6;
        this.createBackground();
        this.createPaper();
        this.createWindowLayer();
        this.createTextWindow();
    };

    Scene_ReadableText.prototype.start = function() {
        Scene_Base.prototype.start.call(this);
        this.startFadeIn(12, false);
    };

    Scene_ReadableText.prototype.terminate = function() {
        this._alive = false;
        Scene_Base.prototype.terminate.call(this);
    };

    Scene_ReadableText.prototype.createBackground = function() {
        var width = Graphics.width;
        var height = Graphics.height;
        var background = new Sprite();
        var snapshot = SceneManager.backgroundBitmap ? SceneManager.backgroundBitmap() : null;

        if (snapshot) {
            background.bitmap = snapshot;
        } else {
            background.bitmap = new Bitmap(width, height);
            background.bitmap.fillAll('#14100c');
        }
        this.addChild(background);

        var dim = new Sprite(new Bitmap(width, height));
        dim.bitmap.fillAll('#0d0a07');
        dim.opacity = 150;
        this.addChild(dim);
    };

    Scene_ReadableText.prototype.createPaper = function() {
        var width = Math.max(320, Math.min(CONFIG.pageWidth, Graphics.width - 96));
        var height = Math.max(240, Math.min(CONFIG.pageHeight, Graphics.height - 88));
        var x = Math.round((Graphics.width - width) / 2);
        var y = Math.round((Graphics.height - height) / 2);
        this._paperRect = { x: x, y: y, w: width, h: height };

        var sprite;
        if (CONFIG.paperImage) {
            var bitmap = ImageManager.loadPicture(CONFIG.paperImage);
            sprite = new Sprite(bitmap);
            sprite.x = x;
            sprite.y = y;
            bitmap.addLoadListener(function() {
                if (bitmap.width > 0 && bitmap.height > 0) {
                    sprite.scale.x = width / bitmap.width;
                    sprite.scale.y = height / bitmap.height;
                } else {
                    // 图片没找到时退回自绘纸面，避免只剩黑底
                    sprite.bitmap = RT.createPaperBitmap(width, height);
                    sprite.x = x - PAPER_PAD;
                    sprite.y = y - PAPER_PAD;
                }
            });
        } else {
            sprite = new Sprite(RT.createPaperBitmap(width, height));
            sprite.x = x - PAPER_PAD;
            sprite.y = y - PAPER_PAD;
        }
        this._paperSprite = sprite;
        this.addChild(sprite);
    };

    Scene_ReadableText.prototype.createTextWindow = function() {
        var rect = this._paperRect;
        var inset = 12;
        var win = new Window_ReadableText(
            rect.x + inset,
            rect.y + inset,
            rect.w - inset * 2,
            rect.h - inset * 2
        );
        this._window = win;
        this.addWindow(win);
        this.loadBook();
    };

    Scene_ReadableText.prototype.loadBook = function() {
        var self = this;
        var title = this._options.title ? RT.plainText(this._options.title) : '';
        if (!this._bookKey) {
            this._window.setError('没有指定文本文件\n请检查道具备注 <book:文件名>');
            return;
        }
        RT.load(this._bookKey, function(text, error) {
            if (!self._alive || !self._window) {
                return;
            }
            if (error) {
                self._window.setError('读不到文本文件\n' + RT.rawPath(self._bookKey) + '\n(' + error + ')');
            } else {
                self._window.setText(text, title);
            }
        });
    };

    Scene_ReadableText.prototype.update = function() {
        Scene_Base.prototype.update.call(this);
        if (this._closing) {
            if (!this.isBusy()) {
                this.popScene();
            }
            return;
        }
        this.updateInput();
    };

    Scene_ReadableText.prototype.updateInput = function() {
        var win = this._window;
        if (!win) {
            return;
        }
        if (this._ignoreFrames > 0) {
            this._ignoreFrames--;
            return;
        }

        var touchX = TouchInput.x;
        var touchY = TouchInput.y;
        var inside = this.isInsidePaper(touchX, touchY);

        if (Input.isTriggered('cancel') || TouchInput.isCancelled()) {
            this.close();
            return;
        }
        if (TouchInput.isTriggered() && !inside) {
            this.close();
            return;
        }
        if (!win.isReady()) {
            return;
        }

        if (TouchInput.wheelY !== 0) {
            win.scrollBy(TouchInput.wheelY * 0.6);
        }
        if (Input.isRepeated('down')) {
            win.scrollBy(8);
        }
        if (Input.isRepeated('up')) {
            win.scrollBy(-8);
        }
        if (Input.isTriggered('pagedown')) {
            win.scrollBy(win.pageHeight());
        }
        if (Input.isTriggered('pageup')) {
            win.scrollBy(-win.pageHeight());
        }

        if (inside && TouchInput.isPressed()) {
            if (!this._dragging) {
                this._dragging = true;
                this._dragLastY = touchY;
            } else if (touchY !== this._dragLastY) {
                win.scrollBy(this._dragLastY - touchY);
                this._dragLastY = touchY;
            }
        } else {
            this._dragging = false;
        }
    };

    Scene_ReadableText.prototype.isInsidePaper = function(x, y) {
        var rect = this._paperRect;
        return rect && x >= rect.x && x <= rect.x + rect.w &&
               y >= rect.y && y <= rect.y + rect.h;
    };

    Scene_ReadableText.prototype.close = function() {
        if (this._closing) {
            return;
        }
        this._closing = true;
        this._dragging = false;
        SoundManager.playCancel();
        this.startFadeOut(10, false);
    };

    RT.Scene_ReadableText = Scene_ReadableText;
    RT.Window_ReadableText = Window_ReadableText;

    //-------------------------------------------------------------------------
    // 道具入口

    var _Scene_ItemBase_determineItem = Scene_ItemBase.prototype.determineItem;
    Scene_ItemBase.prototype.determineItem = function() {
        var item = this.item ? this.item() : null;
        if (item && DataManager.isItem(item) && RT.itemKey(item) && this instanceof Scene_Item) {
            this.useItem();
            return;
        }
        _Scene_ItemBase_determineItem.call(this);
    };

    var _Scene_Item_useItem = Scene_Item.prototype.useItem;
    Scene_Item.prototype.useItem = function() {
        var item = this.item();
        var key = item ? RT.itemKey(item) : '';
        if (key) {
            if (!RT.open(key, { title: item.name })) {
                return;
            }
            this.playSeForItem();
            $gameParty.setLastItem(item);
            $gameParty.consumeItem(item);
            return;
        }
        _Scene_Item_useItem.call(this);
    };

    //-------------------------------------------------------------------------
    // 事件指令：ReadableText open 文件名 / ReadableText close

    var _Game_Interpreter_pluginCommand = Game_Interpreter.prototype.pluginCommand;
    Game_Interpreter.prototype.pluginCommand = function(command, args) {
        _Game_Interpreter_pluginCommand.call(this, command, args);
        if (command !== 'ReadableText' && command !== 'Book') {
            return;
        }
        var sub = String(args[0] || '').toLowerCase();
        if (sub === 'open') {
            RT.open(args.slice(1).join(' '));
        } else if (sub === 'close') {
            RT.close();
        } else if (sub === 'clearcache') {
            RT.clearCache();
        }
    };

    window.ReadableText = RT;
})();
