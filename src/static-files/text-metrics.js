/*! Text Metrics v1.1.0 | (c) Waykitech | MIT License */
var textMetrics = (function () {
    'use strict';

    var EVENT_NAME = 'text-metrics-status-change';
    var NS = '.textMetrics';

    var DEFAULT_MESSAGES = {
        CHARACTERS: 'Characters: %0',
        CHARACTERS_MAX: 'Characters: %0 / %1',
        WORDS: 'Words: %0',
        LINES: 'Lines: %0',
        BYTES: 'Bytes: %0'
    };

    var instances = {};

    function msg(key, args) {
        var fullKey = 'TEXT_METRICS.' + key;
        var text;
        if (typeof apex !== 'undefined' && apex.lang && apex.lang.hasMessage && apex.lang.hasMessage(fullKey)) {
            text = apex.lang.getMessage(fullKey);
        } else {
            text = DEFAULT_MESSAGES[key] || key;
        }
        return String(text).replace(/%(\d)/g, function (m, i) {
            return args && args[i] !== undefined ? String(args[i]) : m;
        });
    }

    function utf8Length(text) {
        if (typeof TextEncoder !== 'undefined') {
            return new TextEncoder().encode(text).length;
        }
        var bytes = 0;
        for (var i = 0; i < text.length; i++) {
            var code = text.charCodeAt(i);
            if (code < 0x80) {
                bytes += 1;
            } else if (code < 0x800) {
                bytes += 2;
            } else if (code >= 0xD800 && code <= 0xDBFF && i + 1 < text.length) {
                bytes += 4;
                i++;
            } else {
                bytes += 3;
            }
        }
        return bytes;
    }

    function measure(text) {
        text = typeof text === 'string' ? text : (text == null ? '' : String(text));
        var trimmed = text.trim();
        return {
            characters: Array.from ? Array.from(text).length : text.length,
            words: trimmed === '' ? 0 : trimmed.split(/\s+/).length,
            lines: text === '' ? 0 : text.split(/\r\n|\r|\n/).length,
            bytes: utf8Length(text)
        };
    }

    function getStatus(characters, max, warningThreshold) {
        if (!(max > 0)) {
            return 'none';
        }
        if (characters > max) {
            return 'over';
        }
        if (characters === max) {
            return 'limit';
        }
        var threshold = Number(warningThreshold);
        if (threshold > 0 && threshold < 100 && characters * 100 >= max * threshold) {
            return 'warning';
        }
        return 'ok';
    }

    function toBoolean(value) {
        return value === true || value === 'Y' || value === 'true';
    }

    function resolveSettings(settings) {
        var s = settings || {};
        var max = parseInt(s.maxCharacters, 10);
        var threshold = parseInt(s.warningThreshold, 10);
        return {
            showCharacters: toBoolean(s.showCharacters),
            showWords: toBoolean(s.showWords),
            showLines: toBoolean(s.showLines),
            showBytes: toBoolean(s.showBytes),
            maxCharacters: max > 0 ? max : 0,
            warningThreshold: threshold >= 0 ? threshold : 80,
            enforceLimit: toBoolean(s.enforceLimit)
        };
    }

    function itemAnchor($el, id) {
        var $wrapper = $('#' + id + '_CONTAINER .t-Form-itemWrapper').first();
        if ($wrapper.length) {
            return $wrapper;
        }
        var $parent = $el.parent();
        return $parent.find('button').length ? $parent : $el;
    }

    function setDescribedBy($el, id, add) {
        var list = ($el.attr('aria-describedby') || '').split(/\s+/).filter(function (v) {
            return v && v !== id;
        });
        if (add) {
            list.push(id);
        }
        if (list.length) {
            $el.attr('aria-describedby', list.join(' '));
        } else {
            $el.removeAttr('aria-describedby');
        }
    }

    function span(text, cssClass) {
        return $('<span>').addClass('text-metrics__item' + (cssClass ? ' ' + cssClass : '')).text(text);
    }

    function update(id) {
        var inst = instances[id];
        if (!inst) {
            return;
        }
        var s = inst.settings;
        var value = inst.$el.val();
        var m = measure(value);
        var max = s.maxCharacters || inst.itemMaxLength;
        var status = getStatus(m.characters, max, s.warningThreshold);

        inst.$box.empty();
        if (s.showCharacters) {
            inst.$box.append(max > 0
                ? span(msg('CHARACTERS_MAX', [m.characters, max]), 'text-metrics__characters')
                : span(msg('CHARACTERS', [m.characters]), 'text-metrics__characters'));
        }
        if (s.showWords) {
            inst.$box.append(span(msg('WORDS', [m.words])));
        }
        if (s.showLines) {
            inst.$box.append(span(msg('LINES', [m.lines])));
        }
        if (s.showBytes) {
            inst.$box.append(span(msg('BYTES', [m.bytes])));
        }

        inst.$box
            .removeClass('text-metrics--ok text-metrics--warning text-metrics--limit text-metrics--over')
            .addClass(status !== 'none' ? 'text-metrics--' + status : '');

        if (status !== inst.status) {
            inst.status = status;
            inst.$el.trigger(EVENT_NAME, {
                status: status,
                characters: m.characters,
                words: m.words,
                lines: m.lines,
                bytes: m.bytes,
                maxCharacters: max
            });
        }
    }

    function destroy(id) {
        var inst = instances[id];
        if (!inst) {
            return;
        }
        inst.$el.off(NS);
        inst.$box.remove();
        setDescribedBy(inst.$el, inst.boxId, false);
        if (inst.addedMaxLength) {
            if (inst.originalMaxLength === undefined) {
                inst.$el.removeAttr('maxlength');
            } else {
                inst.$el.attr('maxlength', inst.originalMaxLength);
            }
        }
        delete instances[id];
    }

    function attach(el, settings) {
        var id = el.id;
        var $el = $(el);

        if (!id || !$el.is('input, textarea')) {
            return;
        }

        destroy(id);

        var originalMaxLength = $el.attr('maxlength');
        var itemMaxLength = parseInt(originalMaxLength, 10);
        var inst = {
            $el: $el,
            settings: settings,
            itemMaxLength: itemMaxLength > 0 ? itemMaxLength : 0,
            originalMaxLength: originalMaxLength,
            addedMaxLength: false,
            boxId: id + '_text_metrics',
            status: undefined
        };

        if (settings.enforceLimit && settings.maxCharacters > 0) {
            $el.attr('maxlength', settings.maxCharacters);
            inst.addedMaxLength = true;
        }

        inst.$box = $('<div>').attr('id', inst.boxId).addClass('text-metrics');
        itemAnchor($el, id).after(inst.$box);
        setDescribedBy($el, inst.boxId, true);

        instances[id] = inst;

        $el.on('input' + NS + ' change' + NS, function () {
            update(id);
        });

        update(id);
    }

    function init(settings, daContext) {
        var s = resolveSettings(settings);
        var context = daContext || this;
        if (!context || !context.affectedElements) {
            return;
        }
        $(context.affectedElements).each(function () {
            if (this.tagName === 'INPUT' || this.tagName === 'TEXTAREA') {
                attach(this, s);
            } else {
                $(this).find('input, textarea').first().each(function () {
                    attach(this, s);
                });
            }
        });
    }

    function getState(id) {
        var inst = instances[id];
        if (!inst) {
            return null;
        }
        var m = measure(inst.$el.val());
        m.maxCharacters = inst.settings.maxCharacters || inst.itemMaxLength;
        m.status = inst.status;
        return m;
    }

    return {
        init: init,
        measure: measure,
        getStatus: getStatus,
        resolveSettings: resolveSettings,
        getState: getState,
        refresh: update,
        destroy: destroy
    };

})();
