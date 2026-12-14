"""The frame's markdown: one row per measure and region, each with a headline number compared to the baseline.

Rows flag; they do not judge (owner: "we're creating art here"). "Watch" says which way is a defect.
"""
from metrics_constants import REPORT_SCALE, RESIDUAL_MAX_PX

S = REPORT_SCALE


def fmt(value, digits=2):
    return '–' if value is None else f'{value:.{digits}f}'


def rows(m):
    """(id, measure, region, ours, NASA, comparison, headline, watch) for every measured row of `m`."""
    out = []
    for kind, label, watch in (('luma', 'luma noise σ', 'grain: well above 1'),
                               ('chroma', 'chroma noise σ', 'colour grain: well above 1')):
        for region, v in m['noise'][kind].items():
            if v:
                out.append((f'noise.{kind}.{region}', label, region, fmt(S * v['ours']), fmt(S * v['nasa']),
                            f"× {fmt(v['ratio'])}", v['ratio'], watch))
    for key, label, region in (('starColour', 'star colour, per star', 'rings'),
                               ('dustColour', 'lane colour, per px', 'dust')):
        v = m[key]
        if v:
            hue = v['hue']['median'] if v['hue'] else None
            out.append((key, label, f"{region} (n {v['count']})", '', '',
                        f"ΔE {fmt(S * v['deltaE']['median'])} ({fmt(S * v['deltaE']['p10'])}–{fmt(S * v['deltaE']['p90'])}),"
                        f" hue Δ {fmt(hue, 0)}°, chroma × {fmt(v['chromaRatio'])}", S * v['deltaE']['median'],
                        'colour lost (chroma ≪ 1) or posterised (ΔE high)'))
    for region, v in m['offset'].items():
        if v:
            out.append((f'offset.{region}', 'colour offset', region, '', '',
                        f"Δa {fmt(S * v['da'])}, Δb {fmt(S * v['db'])} (|{fmt(S * v['length'])}| at {fmt(v['hueDeg'], 0)}°)",
                        S * v['length'], 'an unintended cast'))
    g = m['gradient']
    if g['ours'] and g['nasa']:
        out.append(('gradient.ab', 'cast gradient, Δab across frame', 'background', fmt(S * g['ours']['abAcrossFrame']),
                    fmt(S * g['nasa']['abAcrossFrame']), f"{fmt(S * (g['ours']['abAcrossFrame'] - g['nasa']['abAcrossFrame']))}",
                    S * g['ours']['abAcrossFrame'], 'a slope in ours where NASA is flat'))
        out.append(('gradient.L', 'brightness gradient, L slope / deg', 'background', fmt(S * g['ours']['L']['slopePerDeg']),
                    fmt(S * g['nasa']['L']['slopePerDeg']), '', S * g['ours']['L']['slopePerDeg'], 'an uneven sky'))
    for region, v in m['detail'].items():
        if v:
            out.append((f'detail.{region}', 'detail per scale, ours / NASA', region, '', '',
                        ' · '.join(f'{band} × {fmt(r)}' for band, r in v.items()), list(v.values())[0],
                        'smeared (≪ 1) or overcooked (≫ 1)'))
    for region, v in m['tone'].items():
        if v:
            out.append((f'tone.{region}', 'tone, L ours − NASA', region, '', '',
                        ' · '.join(f'{p} {fmt(S * d, 1)}' for p, d in v.items()), S * v['p50'],
                        'crushed blacks, clipped highlights'))
    return out


def markdown(about, result, files, baseline):
    """The frame's report section; image paths are relative to the field's folder."""
    frame = about['key'].split('/')[1]
    reg = result['registration']
    head = [f"## {about['key']}", '',
            f"View ra {about['view']['ra']:.4f}, dec {about['view']['dec']:.4f}, fov {about['view']['fovDeg']:.4f} deg, "
            f"rotation {about['view']['rotationDeg']:.2f} deg; {about['size'][0]}×{about['size'][1]} px.",
            f"Registration: {fmt(reg['residualPx'], 3)} px median residual over {reg['pairs']} star pairs "
            f"(fails over {RESIDUAL_MAX_PX}).", '']
    if not result['registered']:
        return '\n'.join(head + ['**Not registered: no measures.**', '', f'![side by side]({frame}/side-by-side.png)', ''])
    head.append('Regions (px): ' + ', '.join(f'{k} {v}' for k, v in result['regionPx'].items()) + '.')
    head += ['', f'OKLab ×{S}. Left ours, right NASA.', '']
    head += [f'**{name}**  \n![{name}]({frame}/{file})  ' for name, file in files.items()]
    base = {r[0]: r[6] for r in rows(baseline)} if baseline else {}
    table = ['', '| measure | region | ours | NASA | ours vs NASA | Δ baseline | watch |', '| --- | --- | --- | --- | --- | --- | --- |']
    for row_id, label, region, ours, nasa, cmp, headline, watch in rows(result['metrics']):
        delta = fmt(headline - base[row_id]) if row_id in base and headline is not None else '–'
        table.append(f'| {label} | {region} | {ours} | {nasa} | {cmp} | {delta} | {watch} |')
    return '\n'.join(head + table + [''])
