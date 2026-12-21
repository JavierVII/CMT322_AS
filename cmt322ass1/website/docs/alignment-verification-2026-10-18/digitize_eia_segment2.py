"""Digitize a published map, not an engineering alignment.

Python dependencies: numpy, scipy, pyproj, Pillow, PyMuPDF. Install them in a
research-only environment; none are website runtime dependencies.
Run from any working directory. An optional --deps argument adds a local
research dependency directory to sys.path.
"""
from pathlib import Path
import argparse
import hashlib
import json
import sys

parser = argparse.ArgumentParser()
parser.add_argument('--deps')
args = parser.parse_args()
if args.deps:
    sys.path.insert(0, args.deps)

import numpy as np
from scipy.optimize import least_squares
from pyproj import Transformer, Geod
from PIL import Image, ImageDraw
import pymupdf

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'sources' / 'eia-segment2-executive.pdf'
SOURCE_URL = 'https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf'
MAP_IMAGE = ROOT / 'sources' / 'eia-page-078-map.jpg'
with pymupdf.open(SOURCE) as pdf:
    page = pdf[77]
    raster = next(im for im in page.get_images(full=True) if im[2:4] == (940, 650))
    MAP_IMAGE.write_bytes(pdf.extract_image(raster[0])['image'])

# Observed tick centres in the embedded image's ORIGINAL 940 x 650 pixels.
# These are one-dimensional geographic constraints, not invented 2-D GCPs.
# Longitude ticks lie on the bottom border y=635; latitude ticks on x=10.
longitude_ticks = [
    {'pixel': [102, 635], 'longitude': 100 + 20/60, 'label': '100 20 00 E'},
    {'pixel': [224, 635], 'longitude': 100 + 20/60 + 30/3600, 'label': '100 20 30 E'},
    {'pixel': [345, 635], 'longitude': 100 + 21/60, 'label': '100 21 00 E'},
    {'pixel': [467, 635], 'longitude': 100 + 21/60 + 30/3600, 'label': '100 21 30 E'},
    {'pixel': [589, 635], 'longitude': 100 + 22/60, 'label': '100 22 00 E'},
    {'pixel': [710, 635], 'longitude': 100 + 22/60 + 30/3600, 'label': '100 22 30 E'},
]
latitude_ticks = [
    {'pixel': [10, 127], 'latitude': 5 + 25/60, 'label': '5 25 00 N'},
    {'pixel': [10, 249], 'latitude': 5 + 24/60 + 30/3600, 'label': '5 24 30 N'},
    {'pixel': [10, 370], 'latitude': 5 + 24/60, 'label': '5 24 00 N'},
    {'pixel': [10, 491], 'latitude': 5 + 23/60 + 30/3600, 'label': '5 23 30 N'},
    {'pixel': [10, 613], 'latitude': 5 + 23/60, 'label': '5 23 00 N'},
]

# Source explicitly declares WGS 1984 UTM zone 47N. The north-up, rectangular
# map frame allows independent horizontal/vertical pixel scales. No rotation,
# shear, station coordinates, coastline guesses or basemap matching are fitted.
# Transform: E = e0 + sx*x, N = n0 - sy*y (metres), then EPSG:32647 -> 4326.
to_geo = Transformer.from_crs(32647, 4326, always_xy=True)
to_utm = Transformer.from_crs(4326, 32647, always_xy=True)
geod = Geod(ellps='WGS84')

def pixel_geo(pixel, params):
    e0, n0, sx, sy = params
    x, y = pixel
    return to_geo.transform(e0 + sx*x, n0 - sy*y)

def residuals(params, longitude_indices, latitude_indices):
    result = []
    for i in longitude_indices:
        tick = longitude_ticks[i]
        lon, _ = pixel_geo(tick['pixel'], params)
        result.append((lon - tick['longitude']) * 110825)
    for i in latitude_indices:
        tick = latitude_ticks[i]
        _, lat = pixel_geo(tick['pixel'], params)
        result.append((lat - tick['latitude']) * 110584)
    return result

e_guess, n_guess = to_utm.transform(100.3263, 5.4254)
training_lon, training_lat = [0, 2, 5], [0, 2, 4]
fit = least_squares(lambda p: residuals(p, training_lon, training_lat),
                    [e_guess, n_guess, 7.6, 7.6], x_scale='jac',
                    xtol=1e-13, ftol=1e-13, gtol=1e-13)
params = fit.x
holdout_errors = residuals(params, [1, 3, 4], [1, 3])

# Hand-traced visible magenta corridor from the source image, not a smoothed
# reconstruction. At Macallum, begin at the clearly magenta part of the southern
# approach. Independent visual review rejected [92,253] (yellow Segment 1)
# and [101,245] (ambiguous yellow/magenta overlap); these were removed, not
# connected to S19 by a guessed line. The upper parallel fork and piers are
# NOT treated as extra stations.
# Typical source stroke width is 2-5 px; the small branch area is wider.
# Last points include the line beyond Penang Sentral, as the EIA map shows.
trace_pixels = [
    [110,239], [118,236], [124,237], [130,244],
    [136,256], [142,267], [149,274], [159,280], [172,286], [185,291],
    [197,292], [250,292], [320,292], [400,292], [480,292], [550,292],
    [564,292], [575,289], [583,289], [591,291], [602,294], [614,297],
    [621,300], [623,304], [622,313], [619,329], [616,347], [613,365],
    [609,387], [605,409], [601,427], [598,439], [598,446], [600,452],
    [605,458], [614,466], [625,476], [638,486],
]
coordinates = [[round(v, 6) for v in pixel_geo(p, params)] for p in trace_pixels]
utm_line = np.array([to_utm.transform(*p) for p in coordinates])

def point_line_distance(point):
    point = np.array(to_utm.transform(*point))
    best = (float('inf'), None)
    for a, b in zip(utm_line[:-1], utm_line[1:]):
        t = np.clip(np.dot(point-a, b-a)/np.dot(b-a, b-a), 0, 1)
        q = a + t*(b-a)
        dist = np.linalg.norm(point-q)
        if dist < best[0]:
            best = (dist, to_geo.transform(*q))
    return {'distanceMetres': round(float(best[0]), 2),
            'nearestCoordinateOnDigitizedLine': [round(v, 6) for v in best[1]]}

official_station_checks = {
    'S30': {'coordinates': [100+22/60+6.41/3600, 5+24/60+3.40/3600]},
    'S31': {'coordinates': [100+22/60+4.52/3600, 5+23/60+38.38/3600]},
}
for station in official_station_checks.values():
    station.update(point_line_distance(station['coordinates']))
    station['use'] = 'Independent holdout only; never fitted or snapped.'
    station['source'] = 'Same EIA, physical page 7 / printed page 5 coordinate table; table datum unstated.'
    station['interpretation'] = 'Distance from a separately published station-table point to this traced corridor. The figure has no distinct S30/S31 station-centre symbols; this is NOT an independently measured positional error for the line or station.'

legacy_macallum = [100.3335301, 5.408674]
macallum_separation = geod.inv(*legacy_macallum, *coordinates[0])[2]

metadata = {
    'classification': 'EIA-map-digitized-reference',
    'source': SOURCE_URL,
    'sourcePagePhysical': 78,
    'sourcePagePrinted': 76,
    'sourceFigure': 'Proposed Environmental Monitoring - Bathymetry Profiling Locations',
    'sourcePublicationDirectory': '2026/03',
    'sourceFigureLastModifiedText': '04 Sep 2025',
    'sourceSha256': hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
    'imageSha256': hashlib.sha256(MAP_IMAGE.read_bytes()).hexdigest(),
    'imageSizePixels': [940, 650],
    'sourceCRS': 'WGS 1984 UTM zone 47N, EPSG:32647, explicitly printed on the figure.',
    'outputCRS': 'EPSG:4326, longitude then latitude',
    'pixelTransform': {'formula': 'E=e0+sx*x, N=n0-sy*y; EPSG:32647 -> EPSG:4326',
                       'e0': float(params[0]), 'n0': float(params[1]),
                       'sxMetresPerPixel': float(params[2]), 'syMetresPerPixel': float(params[3])},
    'longitudeTicks': longitude_ticks,
    'latitudeTicks': latitude_ticks,
    'trainingTickIndices': {'longitude': training_lon, 'latitude': training_lat},
    'holdoutTickIndices': {'longitude': [1,3,4], 'latitude': [1,3]},
    'trainingConstraintResidualsMetres': residuals(params, training_lon, training_lat),
    'holdoutConstraintResidualsMetres': holdout_errors,
    'maxAbsHoldoutConstraintResidualMetres': max(abs(v) for v in holdout_errors),
    'stationHoldouts': official_station_checks,
    'legacyMacallumCheck': {
        'coordinates': legacy_macallum,
        'source': 'Earlier PEGIS /86 station-roof centroid, not current surveyed station.',
        'distanceToTracedWestEndpointMetres': round(macallum_separation, 2),
        'distanceToTracedCorridor': point_line_distance(legacy_macallum),
        'action': 'No movement, snap or synthetic connecting segment. Different geometry vintages and map stroke ambiguity remain visible.'
    },
    'tracedPixelCoordinates': trace_pixels,
    'sourceStrokeUncertainty': 'Typical 2-5 native pixels, wider at the split; approximately 15-40 m for stroke selection alone. This is not a total error estimate or survey accuracy.',
    'accuracyLimitations': [
        'Only a digitization of the published illustrative EIA map, not authoritative GIS or a final centreline.',
        'One-dimensional axis tick checks measure internal registration consistency, not absolute route accuracy.',
        'Six-decimal output is for storage and does not imply sub-metre accuracy.',
        'No source station was moved or snapped. S30/S31 table datum is unstated, so those comparisons are approximate.',
        'Legacy Macallum station and this branch can differ; no unverified connector is synthesized.',
        'The 2026/02 Plan & Profile CMC2 drawings are dated 19/12/2025, later than this map figure. Their detailed geometry has no verified georeference and is not merged into this trace.',
        'The figure includes terminal track beyond S31; the line end is not the station coordinate.',
    ],
}

feature = {
    'type':'Feature',
    'properties': {
        'id': 'mainland-eia-reference', 'sourceType': 'EIA-map-digitized-reference',
        'accuracy': 'EIA-map-digitized-reference',
        'indicative': True, 'currentAlignmentVerified': False,
        'source': SOURCE_URL, 'sourcePage':78, 'sourcePrintedPage':76,
        'sourcePdfPage': 78, 'mapRevisionDate': '2025-09-04',
        'sourceCRS': 'EPSG:32647 (WGS 1984 UTM zone 47N), printed on the source figure',
        'sourceFigureLastModified': '2025-09-04',
        'method': 'Native raster trace, registered using printed WGS84 UTM47N map-frame ticks. See digitize_eia_segment2.py and eia-segment2-georeferencing.json.',
        'geometryMethod': 'Native raster trace, registered using printed WGS84 UTM47N map-frame ticks. Source corridor width and vintage uncertainty retained; no station snapping.',
        'includesTerminalTrackBeyondS31': True,
        'description': 'Published EIA corridor reference; not a final engineering centreline, navigation line or surveyed position.'
    },
    'geometry': {'type': 'LineString', 'coordinates': coordinates},
}
(ROOT / 'eia-segment2-georeferencing.json').write_text(json.dumps(metadata, indent=2)+'\n', encoding='utf-8')
(ROOT / 'eia-segment2-digitized-reference.geojson').write_text(json.dumps(feature, indent=2)+'\n', encoding='utf-8')

preview = Image.open(MAP_IMAGE).convert('RGB').resize((1880,1300))
draw = ImageDraw.Draw(preview)
points = [(x*2,y*2) for x,y in trace_pixels]
draw.line(points, fill='#ffffff', width=2)
for i,(x,y) in enumerate(points):
    draw.ellipse((x-3,y-3,x+3,y+3), fill='#ffed00')
    if i in [0, 9, 15, 23, 29, len(points)-1]:
        draw.text((x+4,y+4), str(i), fill='#ffff00')
for ticks, axis in [(longitude_ticks,'longitude'),(latitude_ticks,'latitude')]:
    for i,tick in enumerate(ticks):
        x,y=(v*2 for v in tick['pixel'])
        draw.ellipse((x-4,y-4,x+4,y+4),fill='#ff3800')
preview.save(ROOT / 'sources' / 'eia-segment2-trace-review.png')
print(json.dumps({'pixelScale':metadata['pixelTransform'],
                  'holdoutErrorsMetres':holdout_errors,
                  'stationHoldouts':official_station_checks,
                  'firstCoordinate':coordinates[0], 'lastCoordinate':coordinates[-1]},indent=2))
