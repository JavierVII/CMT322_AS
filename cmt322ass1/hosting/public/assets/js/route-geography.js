/**
 * Public planning references checked 2026-10-18. Coordinates: [longitude, latitude].
 * S17 is deliberately unlocated. Dashed island lines join earlier station references.
 * The cross-sea reference is digitized from a dated official EIA map, not a final
 * engineering centreline. Sources/registration: docs/alignment-verification-2026-10-18/.
 */

export const geographicSources = {
  "island": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
  "mainland": "https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf",
  "currentScheme": "https://www.mymrt.com.my/wp-content/uploads/2026/02/PML-PI-Notice-BW-ENG-1.pdf",
  "currentStationList": "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/",
  "planProfile": "https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/02/01-PML-Table-Document_Plan-and-Profile_watermark.pdf"
};

export const geographicStations = [
  {
    "id": "A01",
    "name": "PSR-A",
    "provisional": true,
    "coordinates": [
      100.2438597,
      5.2647525
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "STN A1 STATION",
    "matchMethod": "code_name_variant",
    "matchNote": "Legacy A1 name matches current A01/A1 alias. Reclamation and station siting changed; identical name does not establish identical position.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Old STN A1 reference on a former reclamation scheme. Current PSR-A is provisional; final location and consistency with this legacy roof have not been verified."
  },
  {
    "id": "S02",
    "name": "Permatang Damar Laut",
    "provisional": false,
    "coordinates": [
      100.2558144,
      5.2813988
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "PERMATANG DAMAR LAUT STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S03",
    "name": "Penang International Airport",
    "provisional": false,
    "coordinates": [
      100.2648596,
      5.2956869
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "PENANG AIRPORT STATION",
    "matchMethod": "name_variant",
    "matchNote": "Airport name expanded to Penang International Airport; proposed position may have changed.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S04",
    "name": "Sungai Tiram",
    "provisional": false,
    "coordinates": [
      100.2752696,
      5.3017514
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "SUNGAI TIRAM STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S05",
    "name": "FIZ South",
    "provisional": false,
    "coordinates": [
      100.2831651,
      5.3095684
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "FIZ SOUTH STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S06",
    "name": "FIZ North",
    "provisional": false,
    "coordinates": [
      100.2864121,
      5.3148459
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "FIZ NORTH STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S07",
    "name": "Jalan Tengah",
    "provisional": false,
    "coordinates": [
      100.2833909,
      5.3203722
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "JALAN TENGAH STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S08",
    "name": "SPICE",
    "provisional": false,
    "coordinates": [
      100.2817033,
      5.3279226
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "SPICE STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S09",
    "name": "Bukit Jambul",
    "provisional": false,
    "coordinates": [
      100.2908826,
      5.3326251
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "BUKIT JAMBUL STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S10",
    "name": "Sungai Nibong",
    "provisional": false,
    "coordinates": [
      100.295666,
      5.3335796
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "SUNGAI NIBONG STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S11",
    "name": "Sungai Dua",
    "provisional": false,
    "coordinates": [
      100.300686,
      5.3432832
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "PESTA STATION",
    "matchMethod": "contextual_inference",
    "matchNote": "Current Sungai Dua (S11) is explicitly associated with the handed-over Tapak Pesta site in the state-government Buletin Mutiara report dated 2026-04-10. Legacy PESTA roof association is a contextual inference; unchanged precise station siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S12",
    "name": "Batu Uban",
    "provisional": false,
    "coordinates": [
      100.3039618,
      5.3497084
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "BATU UBAN STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S13",
    "name": "Jalan Universiti",
    "provisional": false,
    "coordinates": [
      100.3107233,
      5.3607839
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "USM STATION",
    "matchMethod": "contextual_inference",
    "matchNote": "Current Jalan Universiti catalogue cites Universiti Sains Malaysia. Proposed match by landmark context; official rename and unchanged siting not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S14",
    "name": "Gelugor",
    "provisional": false,
    "coordinates": [
      100.3105161,
      5.3671186
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "GELUGOR STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S15",
    "name": "Penang Waterfront",
    "provisional": false,
    "coordinates": [
      100.3159041,
      5.374948
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "THE LIGHT STATION",
    "matchMethod": "contextual_inference",
    "matchNote": "Current Penang Waterfront catalogue cites The Light City Development. Proposed match by landmark context; official rename and unchanged siting not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S16",
    "name": "East Jelutong",
    "provisional": false,
    "coordinates": [
      100.3184255,
      5.3873241
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "EAST JELUTONG STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S17",
    "name": "Sungai Pinang",
    "provisional": false,
    "coordinates": null,
    "source": "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/",
    "accuracy": "unverified-no-coordinate",
    "legacy": false,
    "note": "Checked 2026-10-18: the current official page names Fisherman’s Wharf and Hean Chooi Temple nearby, but the checked sources establish no station coordinate. The 2026 station-context PDF covers S30/S31 and depot only. A legacy SKY CAB footprint and a groundbreaking venue are not verified counterparts; no coordinate is substituted.",
    "verificationDate": "2026-10-18"
  },
  {
    "id": "S18",
    "name": "Bandar Sri Pinang",
    "provisional": false,
    "coordinates": [
      100.3289649,
      5.4021343
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "BANDAR SRI PINANG STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S19",
    "name": "Macallum",
    "provisional": false,
    "coordinates": [
      100.3335301,
      5.408674
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "MACALLUM STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S20",
    "name": "KOMTAR",
    "provisional": false,
    "coordinates": [
      100.3335142,
      5.4122281
    ],
    "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
    "accuracy": "legacy-planning-approximate",
    "legacy": true,
    "legacyName": "KOMTAR STATION",
    "matchMethod": "exact_name",
    "matchNote": "Matched by station name, not old codes or array position. Current siting is not verified.",
    "coordinateMethod": "Area-weighted centroid of a legacy station-roof polygon in longitude/latitude; not a station entrance.",
    "sourceCRS": "EPSG:4326",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Legacy public planning reference only. Matching a station identity does not establish that its current planned location is unchanged."
  },
  {
    "id": "S30",
    "name": "Jalan Bagan Luar",
    "provisional": true,
    "coordinates": [
      100.3684472,
      5.4009444
    ],
    "source": "https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf",
    "accuracy": "official-planning-point-datum-unverified",
    "legacy": false,
    "sourcePdfPage": 7,
    "sourcePrintedPage": 5,
    "coordinateMethod": "Printed DMS coordinate converted to decimal degrees.",
    "sourceCRS": null,
    "displayCRSAssumption": "WGS84 longitude/latitude; source coordinate table does not state its datum.",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Provisional station. EIA states that a station design layout was not prepared at that stage. Point is not an entrance or a final footprint."
  },
  {
    "id": "S31",
    "name": "Penang Sentral",
    "provisional": false,
    "coordinates": [
      100.3679222,
      5.3939944
    ],
    "source": "https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf",
    "accuracy": "official-planning-point-datum-unverified",
    "legacy": false,
    "sourcePdfPage": 7,
    "sourcePrintedPage": 5,
    "coordinateMethod": "Printed DMS coordinate converted to decimal degrees.",
    "sourceCRS": null,
    "displayCRSAssumption": "WGS84 longitude/latitude; source coordinate table does not state its datum.",
    "horizontalAccuracyMetres": null,
    "currentAlignmentVerified": false,
    "note": "Planning reference from the EIA coordinate table; not a final station centre, footprint, or entrance."
  }
];

export const geographicRoute = {
  "type": "FeatureCollection",
  "name": "Mutiara Line references with separate geometry provenance",
  "metadata": {
    "checkedOn": "2026-10-18",
    "indicative": true,
    "warning": "The cross-sea line is digitized from a map last modified 2025-09-04 in the 2026 EIA, not a final engineering centreline. Island lines still join legacy station references. S17 is unlocated. No station snapping, inferred connector or surveyed elevation is supplied."
  },
  "features": [
    {
      "type": "Feature",
      "id": "island",
      "properties": {
        "id": "island",
        "indicative": true,
        "accuracy": "indicative-station-centre-connections",
        "geometryMethod": "Straight connections between the referenced station points; not surveyed track geometry.",
        "stationIds": [
          "A01",
          "S02",
          "S03",
          "S04",
          "S05",
          "S06",
          "S07",
          "S08",
          "S09",
          "S10",
          "S11",
          "S12",
          "S13",
          "S14",
          "S15",
          "S16",
          "S18",
          "S19",
          "S20"
        ],
        "branch": "island",
        "source": "https://pegis.penang.gov.my/arcgis/rest/services/Hosted/GeorgeTown_Heritage_3D_WFL1/FeatureServer/86",
        "missingStationIds": [
          "S17"
        ],
        "note": "S17 is unlocated: the direct S16-to-S18 segment skips this unresolved station. A01 is a legacy reference for the provisional PSR-A station. These segments do not reproduce actual track curves."
      },
      "geometry": {
        "type": "LineString",
        "coordinates": [
          [
            100.2438597,
            5.2647525
          ],
          [
            100.2558144,
            5.2813988
          ],
          [
            100.2648596,
            5.2956869
          ],
          [
            100.2752696,
            5.3017514
          ],
          [
            100.2831651,
            5.3095684
          ],
          [
            100.2864121,
            5.3148459
          ],
          [
            100.2833909,
            5.3203722
          ],
          [
            100.2817033,
            5.3279226
          ],
          [
            100.2908826,
            5.3326251
          ],
          [
            100.295666,
            5.3335796
          ],
          [
            100.300686,
            5.3432832
          ],
          [
            100.3039618,
            5.3497084
          ],
          [
            100.3107233,
            5.3607839
          ],
          [
            100.3105161,
            5.3671186
          ],
          [
            100.3159041,
            5.374948
          ],
          [
            100.3184255,
            5.3873241
          ],
          [
            100.3289649,
            5.4021343
          ],
          [
            100.3335301,
            5.408674
          ],
          [
            100.3335142,
            5.4122281
          ]
        ]
      }
    },
    {
      "type": "Feature",
      "properties": {
        "id": "mainland",
        "sourceType": "EIA-map-digitized-reference",
        "accuracy": "EIA-map-digitized-reference",
        "indicative": true,
        "currentAlignmentVerified": false,
        "source": "https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf",
        "sourcePage": 78,
        "sourcePrintedPage": 76,
        "sourcePdfPage": 78,
        "mapRevisionDate": "2025-09-04",
        "sourceCRS": "EPSG:32647 (WGS 1984 UTM zone 47N), printed on the source figure",
        "sourceFigureLastModified": "2025-09-04",
        "method": "Native raster trace, registered using printed WGS84 UTM47N map-frame ticks. See digitize_eia_segment2.py and eia-segment2-georeferencing.json.",
        "geometryMethod": "Native raster trace, registered using printed WGS84 UTM47N map-frame ticks. Source corridor width and vintage uncertainty retained; no station snapping.",
        "includesTerminalTrackBeyondS31": true,
        "description": "Published EIA corridor reference; not a final engineering centreline, navigation line or surveyed position.",
        "branch": "mainland",
        "stationIds": [
          "S19",
          "S30",
          "S31"
        ],
        "stationIdsMeaning": "Topological branch membership only; station points are not trace vertices.",
        "missingStationIds": [],
        "horizontalAccuracyMetres": null,
        "note": "Registered from the map-frame ticks on EIA physical page 78 / printed page 76. Source map revised 2025-09-04. Later public-inspection drawings dated 2025-12-19 were reviewed separately but not georeferenced or merged. Terminal track extends beyond S31. Existing station points were neither moved nor used to fit the trace."
      },
      "geometry": {
        "type": "LineString",
        "coordinates": [
          [
            100.333946,
            5.40897
          ],
          [
            100.334495,
            5.409174
          ],
          [
            100.334906,
            5.409105
          ],
          [
            100.335316,
            5.408624
          ],
          [
            100.335726,
            5.4078
          ],
          [
            100.336135,
            5.407045
          ],
          [
            100.336614,
            5.406563
          ],
          [
            100.337298,
            5.40615
          ],
          [
            100.338188,
            5.405737
          ],
          [
            100.339078,
            5.405392
          ],
          [
            100.339901,
            5.405322
          ],
          [
            100.343533,
            5.405314
          ],
          [
            100.34833,
            5.405303
          ],
          [
            100.353812,
            5.405291
          ],
          [
            100.359295,
            5.405278
          ],
          [
            100.364092,
            5.405268
          ],
          [
            100.365051,
            5.405266
          ],
          [
            100.365805,
            5.40547
          ],
          [
            100.366354,
            5.405468
          ],
          [
            100.366902,
            5.40533
          ],
          [
            100.367655,
            5.405123
          ],
          [
            100.368477,
            5.404915
          ],
          [
            100.368956,
            5.404708
          ],
          [
            100.369093,
            5.404433
          ],
          [
            100.369023,
            5.403816
          ],
          [
            100.368815,
            5.402719
          ],
          [
            100.368606,
            5.401485
          ],
          [
            100.368398,
            5.400251
          ],
          [
            100.36812,
            5.398743
          ],
          [
            100.367843,
            5.397235
          ],
          [
            100.367566,
            5.396001
          ],
          [
            100.367359,
            5.395178
          ],
          [
            100.367358,
            5.394698
          ],
          [
            100.367494,
            5.394286
          ],
          [
            100.367835,
            5.393874
          ],
          [
            100.368451,
            5.393324
          ],
          [
            100.369203,
            5.392636
          ],
          [
            100.370093,
            5.391948
          ]
        ]
      },
      "id": "mainland"
    }
  ]
};
