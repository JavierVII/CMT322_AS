// MRT Corp station catalogue. Coordinates and precision are separately documented in route-geography.js.
export const routeData = {
  "checkedOn": "2026-10-18",
  "purpose": "Source-based station catalogue for research; no surveyed coordinates or engineering route geometry.",
  "authoritativeCount": {
    "regularStations": 20,
    "provisionalStations": 2,
    "totalListed": 22,
    "source": "https://www.mymrt.com.my/wp-content/uploads/2026/02/PML-PI-Notice-BW-ENG-1.pdf"
  },
  "projectPageSummary": {
    "viaductLengthKm": 29.67,
    "source": "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/",
    "note": "Do not sum or infer exact route length from a schematic; the MRT Corp legacy page still says 29.5 km/21 stations."
  },
  "geometry": null,
  "topology": {
    "islandBranch": [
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
      "S17",
      "S18",
      "S19",
      "S20"
    ],
    "mainlandBranch": [
      "S19",
      "S30",
      "S31"
    ],
    "note": "Macallum is the branch point. Do not connect KOMTAR directly to S30 or model all 22 as one serial chain."
  },
  "stations": [
    {
      "id": "A01",
      "name": "PSR-A",
      "provisional": true,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Silicon Island / PSR Island A"
      ],
      "nearbyEvidence": "Planned/reclaimed island context, not an existing operating LRT stop.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/",
        "https://www.mymrt.com.my/wp-content/uploads/2026/02/PML-PI-Notice-BW-ENG-1.pdf"
      ],
      "sourceCodeVariants": [
        "A01",
        "A1"
      ],
      "codeNote": "Project station card: A01. February 2026 notice: A1. These refer to the same provisional PSR-A entry, not separate stations."
    },
    {
      "id": "S02",
      "name": "Permatang Damar Laut",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Permatang Damar Laut",
        "Kampung Binjai",
        "Kampung Seronok"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S03",
      "name": "Penang International Airport",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Penang International Airport"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S04",
      "name": "Sungai Tiram",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Penang International Airport"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S05",
      "name": "FIZ South",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Bayan Lepas Free Industrial Zone"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S06",
      "name": "FIZ North",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Snake Temple",
        "Sri Vishwanather Sri Visalatchi Temple",
        "Than Hsiang Temple"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S07",
      "name": "Jalan Tengah",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Pantai Hospital",
        "SK Seri Permai"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S08",
      "name": "SPICE",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "SPICE Arena",
        "Setia SPICE Aquatic Centre",
        "Padang Koperasi Tunas Muda"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S09",
      "name": "Bukit Jambul",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Bukit Jambul Complex",
        "Rapid Penang Bus Hub",
        "SK Bayan Baru"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S10",
      "name": "Sungai Nibong",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "SMK Sungai Nibong",
        "Surau An-Nur"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S11",
      "name": "Sungai Dua",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Tapak Pesta Sungai Nibong",
        "Rapid Penang Bus Depot",
        "Terminal Bus Ekspress"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S12",
      "name": "Batu Uban",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "JPJ office"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S13",
      "name": "Jalan Universiti",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Universiti Sains Malaysia (USM)"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S14",
      "name": "Gelugor",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Pejabat Pos Gelugor",
        "Sri Veerama Kaliamman Devasthanam Temple",
        "Penang Veterinary Centre"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S15",
      "name": "Penang Waterfront",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "The Light City Development",
        "Penang Waterfront Convention Centre",
        "Lotus Hypermarket"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S16",
      "name": "East Jelutong",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [],
      "nearbyEvidence": "No specific nearby landmark added without source evidence.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S17",
      "name": "Sungai Pinang",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Fisherman’s Wharf",
        "Hean Chooi Temple"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S18",
      "name": "Bandar Sri Pinang",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Masjid Al Bukhary"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S19",
      "name": "Macallum",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": true,
      "interchangeDetails": [
        {
          "kind": "planned_branch_interchange",
          "connections": [
            "KOMTAR branch",
            "Penang Sentral branch"
          ]
        }
      ],
      "nearby": [
        "Pasar Borong Pulau Mutiara",
        "D’orient Mall"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S20",
      "name": "KOMTAR",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": true,
      "interchangeDetails": [
        {
          "kind": "future_metro_interchange",
          "connections": [
            "future metro lines"
          ],
          "note": "Do not present these future metro lines as currently operating."
        }
      ],
      "nearby": [
        "KOMTAR Tower",
        "1st Avenue Mall",
        "George Town UNESCO World Heritage Site"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": null,
      "coordinateStatus": "not_verified",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/"
      ]
    },
    {
      "id": "S30",
      "name": "Jalan Bagan Luar",
      "provisional": true,
      "status": "planned_not_operational",
      "interchange": false,
      "interchangeDetails": [],
      "nearby": [
        "Taman Selat",
        "Taman Jawa",
        "Straits City",
        "Crowne Plaza Penang Hotel",
        "Taman Bagan Baru"
      ],
      "nearbyEvidence": "Areas/developments named on the official EIA PDF page 7 (printed page 5). Their current opening status, distance, and walking access are not independently checked.",
      "coordinates": [
        100.3684472,
        5.4009444
      ],
      "coordinateStatus": "official_EIA_planning_point_datum_unstated",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/02/02-PML-Table-Document_Site-Context-Plan_watermark-1.pdf",
        "https://www.mymrt.com.my/wp-content/uploads/2026/02/PML-PI-Notice-BW-ENG-1.pdf",
        "https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf"
      ],
      "coordinateSource": {
        "stationCode": "S30",
        "name": "Jalan Bagan Luar",
        "provisional": true,
        "stationStatus": "planned_not_operational",
        "source": "https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf",
        "sourcePdfPage": 7,
        "sourcePrintedPage": 5,
        "sourceLongitudeDMS": "100°22′6.41″E",
        "sourceLatitudeDMS": "5°24′3.40″N",
        "sourceDatum": "not stated in coordinate table",
        "displayCRSAssumption": "WGS84 longitude/latitude for draft web-map display; not a verified datum transformation",
        "accuracy": "unknown; printed decimal seconds do not establish survey accuracy",
        "evidenceImage": "eia-segment2-page-007.png",
        "checkedOn": "2026-10-18"
      },
      "planningNote": "EIA states no station design layout has yet been prepared for this provisional station."
    },
    {
      "id": "S31",
      "name": "Penang Sentral",
      "provisional": false,
      "status": "planned_not_operational",
      "interchange": true,
      "interchangeDetails": [
        {
          "kind": "planned_connection_to_existing_transport",
          "connections": [
            "KTM Komuter",
            "KTM ETS",
            "Butterworth Ferry Terminal"
          ]
        },
        {
          "kind": "future_metro_interchange",
          "connections": [
            "future metro lines"
          ]
        }
      ],
      "nearby": [
        "KTM Butterworth",
        "Butterworth Ferry Terminal",
        "SMK Convent Butterworth"
      ],
      "nearbyEvidence": "Named associations in the official project page; no distance, access-route, current opening status, or geographic coordinates verified.",
      "coordinates": [
        100.3679222,
        5.3939944
      ],
      "coordinateStatus": "official_EIA_planning_point_datum_unstated",
      "sources": [
        "https://laluanmutiara.mymrt.com.my/lrt-mutiara-line/",
        "https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf"
      ],
      "coordinateSource": {
        "stationCode": "S31",
        "name": "Penang Sentral",
        "provisional": false,
        "stationStatus": "planned_not_operational",
        "source": "https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/03/EIA-PML-SEGMENT-2-EXECUTIVE-SUMMARY-DAN-RINGKASAN-EKSEKUTIF.pdf",
        "sourcePdfPage": 7,
        "sourcePrintedPage": 5,
        "sourceLongitudeDMS": "100°22′4.52″E",
        "sourceLatitudeDMS": "5°23′38.38″N",
        "sourceDatum": "not stated in coordinate table",
        "displayCRSAssumption": "WGS84 longitude/latitude for draft web-map display; not a verified datum transformation",
        "accuracy": "unknown; printed decimal seconds do not establish survey accuracy",
        "evidenceImage": "eia-segment2-page-007.png",
        "checkedOn": "2026-10-18"
      }
    }
  ]
};
export const stations=routeData.stations;
