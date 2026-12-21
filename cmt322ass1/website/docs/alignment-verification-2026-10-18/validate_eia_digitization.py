"""Independent read-only numerical audit; writes only validation-results.json."""
from pathlib import Path
import hashlib
import json
import sys

sys.path.insert(0, 'E:/web/sites/.tools/alignment-research')
import numpy as np
from pyproj import Transformer
from scipy.optimize import least_squares

root = Path(__file__).resolve().parent
meta = json.loads((root/'eia-segment2-georeferencing.json').read_text())
feature = json.loads((root/'eia-segment2-digitized-reference.geojson').read_text())
inverse = Transformer.from_crs('EPSG:32647', 'EPSG:4326', always_xy=True)
forward = Transformer.from_crs('EPSG:4326', 'EPSG:32647', always_xy=True)
t = meta['pixelTransform']
published = np.array([t['e0'],t['n0'],t['sxMetresPerPixel'],t['syMetresPerPixel']])

def geographic(pixel, parameters):
    return inverse.transform(parameters[0] + pixel[0]*parameters[2], parameters[1] - pixel[1]*parameters[3])

def residual(parameters, selection):
    values=[]
    for axis, component, metres in [('longitude',0,110825),('latitude',1,110584)]:
        for index in selection[axis]:
            tick=meta[axis+'Ticks'][index]
            values.append((geographic(tick['pixel'],parameters)[component]-tick[axis])*metres)
    return np.array(values)

initial=forward.transform(100.326,5.425)
refit=least_squares(lambda p:residual(p,meta['trainingTickIndices']),[initial[0],initial[1],7.5,7.5],x_scale='jac',xtol=1e-13,ftol=1e-13,gtol=1e-13).x
training=residual(published,meta['trainingTickIndices'])
holdout=residual(published,meta['holdoutTickIndices'])
generated=[[round(v,6) for v in geographic(p,published)] for p in meta['tracedPixelCoordinates']]
line=np.array([forward.transform(*p) for p in feature['geometry']['coordinates']])
distances={}
for name, record in meta['stationHoldouts'].items():
    p=np.array(forward.transform(*record['coordinates']))
    distances[name]=float(min(np.linalg.norm(p-(a+np.clip(np.dot(p-a,b-a)/np.dot(b-a,b-a),0,1)*(b-a))) for a,b in zip(line[:-1],line[1:])))

checks={
    'sourceHashMatches':hashlib.sha256((root/'sources/eia-segment2-executive.pdf').read_bytes()).hexdigest()==meta['sourceSha256'],
    'imageHashMatches':hashlib.sha256((root/'sources/eia-page-078-map.jpg').read_bytes()).hexdigest()==meta['imageSha256'],
    'trainingHoldoutDisjoint':all(set(meta['trainingTickIndices'][axis]).isdisjoint(meta['holdoutTickIndices'][axis]) for axis in ['longitude','latitude']),
    'allExportedCoordinatesReproduce':generated==feature['geometry']['coordinates'],
    'longitudeLatitudeOrderAndPenangBounds':all(100.32<lon<100.39 and 5.38<lat<5.43 for lon,lat in generated),
    'yellowSegment1EndpointsRemoved':meta['tracedPixelCoordinates'][0]==[110,239] and [92,253] not in meta['tracedPixelCoordinates'] and [101,245] not in meta['tracedPixelCoordinates'],
    'referenceOnlyClaim':feature['properties'].get('indicative') is True and feature['properties'].get('currentAlignmentVerified') is False,
    'figureRevisionRetained':feature['properties'].get('mapRevisionDate')=='2025-09-04',
}
result={
    'scope':'Independent numerical recalculation plus separate visual review; not a survey or latest-alignment certification.',
    'checks':checks,
    'maxParameterDifferenceIndependentRefit':float(max(abs(refit-published))),
    'trainingResidualMetres':training.tolist(),
    'holdoutResidualMetres':holdout.tolist(),
    'maxAbsoluteHoldoutResidualMetres':float(max(abs(holdout))),
    'stationToPolylineDistancesMetres':distances,
    'vertexCount':len(generated),
    'firstCoordinate':generated[0],
    'lastCoordinate':generated[-1],
    'importantLimit':'Tick residuals are internal registration consistency, and station distances are cross-source plausibility checks. Neither is the true positional error of the alignment.'
}
(root/'validation-results.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result,indent=2))
assert all(checks.values())
assert result['maxParameterDifferenceIndependentRefit'] < .001
