import html
import re

from usfx import parse_usfx


def parse_usfm(text):
    tokens = list(re.finditer(r'\\([+a-zA-Z][a-zA-Z0-9-]*\*?|\*)', text))
    output = []
    code = None
    index = 0
    while index < len(tokens):
        token = tokens[index]
        tag = token[1].lstrip('+')
        value = text[token.end():tokens[index + 1].start() if index + 1 < len(tokens) else len(text)]
        if tag == 'id':
            code = value.split()[0]
            output.append(f'<book id="{html.escape(code)}">')
        elif tag in {'c', 'v'}:
            parts = value.strip().split(None, 1)
            if not parts:
                raise ValueError(f'Missing {tag} label')
            output.append(f'<{tag} id="{html.escape(parts[0])}"/>')
            if len(parts) > 1:
                output.append(html.escape(parts[1]))
        elif tag in {'f', 'x', 'fig'}:
            fields = []
            end_tag = tag + '*'
            index += 1
            while index < len(tokens) and tokens[index][1] != end_tag:
                child = tokens[index]
                child_value = text[child.end():tokens[index + 1].start() if index + 1 < len(tokens) else len(text)]
                if child[1].lstrip('+') == 'w':
                    child_value = child_value.removeprefix(' ').split('|', 1)[0]
                if not child[1].endswith(('-s', '-e')) and not child_value.lstrip().startswith('|'):
                    fields.append(child_value)
                index += 1
            if index >= len(tokens):
                raise ValueError(f'Unclosed USFM {tag}')
            if tag != 'fig':
                output.append(f'<{tag}>{html.escape(" ".join(fields))}</{tag}>')
            end = tokens[index]
            tail = text[end.end():tokens[index + 1].start() if index + 1 < len(tokens) else len(text)]
            output.append(html.escape(tail))
        elif tag == 'w':
            output.append(html.escape(value.removeprefix(' ').split('|', 1)[0]))
        elif tag in {'h', 'toc1', 'toc2', 'toc3'}:
            element = 'h' if tag == 'h' else 'toc'
            level = '' if tag == 'h' else f' level="{tag[-1]}"'
            output.append(f'<{element}{level}>{html.escape(value)}</{element}>')
        elif re.fullmatch(r'(s\d*|d)', tag):
            output.append(f'<s>{html.escape(value)}</s>')
        elif tag == 'vp':
            output.append(f'<vp>{html.escape(value.strip())}</vp>')
        elif tag in {'usfm', 'ide', 'rem', 'cl', 'ca', 'va'} or re.fullmatch(r'i[a-z]+\d*|m[tser]\d*|r', tag):
            pass
        elif tag.endswith(('-s', '-e')) or value.lstrip().startswith('|'):
            pass
        else:
            if re.fullmatch(r'[pqmb][a-z]*\d*', tag):
                output.append(' ')
            output.append(html.escape(value))
        index += 1
    if not code:
        raise ValueError('USFM file has no book identifier')
    raw = ('<usfx>' + ''.join(output) + '</book></usfx>').encode()
    return parse_usfx(raw, {code})
