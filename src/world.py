"""Natural Earth I projection shared by the city pins and the offline basemap."""

from math import radians


def project(longitude, latitude):
    # Natural Earth I in a 1000 × 520 viewport, with a small ocean margin.
    lon, lat = radians(longitude), radians(latitude)
    t = lat * lat
    x = lon * (0.8707 - 0.131979*t - 0.013791*t**2 + 0.003971*t**5 - 0.001529*t**6)
    y = lat * (1.007226 + 0.015085*t - 0.044475*t**3 + 0.028874*t**4 - 0.005916*t**5)
    return round(500 + 178*x, 2), round(260 - 178*y, 2)


if __name__ == '__main__':
    # Optional map regeneration: python src/world.py /path/to/ne_50m_land.geojson
    import json
    import sys
    from pathlib import Path

    def simplify(points):
        """Keep the coastline within a fraction of a pixel at the default scale."""
        a, b = points[0], points[-1]
        segment = b - a
        if segment == 0:
            distances = [abs(p - a) for p in points]
        else:
            distances = [abs(((p - a) / segment).imag) * abs(segment) for p in points]
        k = distances.index(max(distances))
        if distances[k] < 1.6:
            return [a, b]
        return simplify(points[:k+1])[:-1] + simplify(points[k:])

    def path(coords, closed=False):
        points = []
        for lon, lat in coords:
            x, y = project(lon, lat)
            points.append(complex(round(10*x), round(10*y)))
        points = simplify(points)
        if closed and len(points) < 4:
            return ''
        deltas = [points[0]] + [q-p for p, q in zip(points, points[1:])]
        return 'M%d %dl' % (deltas[0].real, deltas[0].imag) + ' '.join(
            '%d %d' % (v.real, v.imag) for v in deltas[1:]) + ('z' if closed else '')

    data = json.loads(Path(sys.argv[1]).read_text())
    coast = []
    for feature in data['features']:
        geom = feature['geometry']
        polygons = geom['coordinates']
        if geom['type'] == 'Polygon':
            polygons = [polygons]
        for polygon in polygons:
            coast.extend(path(ring, True) for ring in polygon)

    grid = [path([(lon, lat) for lat in range(-90, 91)]) for lon in range(-180, 181, 15)]
    grid += [path([(-180, lat), (180, lat)]) for lat in range(-75, 76, 15)]
    result = Path(__file__).resolve().parents[1] / 'img/photography/world.svg'
    result.write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10000 5200">
<title>World map · Natural Earth</title>
<defs>
  <pattern id="dots" width="32" height="32" patternUnits="userSpaceOnUse">
    <rect width="32" height="32" fill="#d9e1f1"/>
    <circle cx="16" cy="16" r="6" fill="#b5c4e2"/>
  </pattern>
</defs>
<path fill="none" stroke="#d8e0ed" stroke-width="6" d="{''.join(grid)}"/>
<path fill="url(#dots)" fill-rule="evenodd" stroke="#b3c2dd" stroke-width="6" stroke-linejoin="round" d="{''.join(coast)}"/>
</svg>
''')
