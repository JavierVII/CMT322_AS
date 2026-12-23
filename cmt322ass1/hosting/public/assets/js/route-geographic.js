import { geographicStations, geographicRoute } from './route-geography.js';

let library;
const endpointsFor=data=>({type:'FeatureCollection',features:data.features.filter(f=>f.properties.type==='detour'&&f.geometry.type==='LineString').flatMap(f=>[0,1].map((end)=>({type:'Feature',properties:{label:end?'B':'A'},geometry:{type:'Point',coordinates:end?f.geometry.coordinates.at(-1):f.geometry.coordinates[0]}})))});
function loadLibrary() {
  if(window.maplibregl)return Promise.resolve(window.maplibregl);
  if(library)return library;
  library=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='assets/vendor/maplibre/maplibre-gl.js';
    script.onload=()=>resolve(window.maplibregl);
    script.onerror=()=>{script.remove();library=null;reject(new Error('Map library unavailable'));};
    document.head.append(script);
  });
  return library;
}

const satelliteStyle={
  version:8,
  glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources:{
    satellite:{type:'raster',tiles:['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg'],tileSize:256,maxzoom:14,
      attribution:'<a href="https://maps.eox.at/" target="_blank" rel="noopener">EOX::Maps</a> · <a href="https://cloudless.eox.at/" target="_blank" rel="noopener">EOxCloudless</a> by <a href="https://eox.at/" target="_blank" rel="noopener">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2024) · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>'},
    terrain:{type:'raster-dem',tiles:['https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,maxzoom:14,
      attribution:'<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Mapzen · USGS · NOAA</a>'},
  },
  layers:[{id:'satellite',type:'raster',source:'satellite',paint:{'raster-saturation':-.12,'raster-contrast':.04}}],
  terrain:{source:'terrain',exaggeration:1},
};

export function mountGeographic({container,view,selected,source='demo',strings:r,onSelect,onStatus,camera,informationIds=[],overlay={type:'FeatureCollection',features:[]},onFeature=()=>{},onBusinessPreview=()=>{},onBusinessLeave=()=>{},onBusinessMove=()=>{},focusSelectedOnLoad=false}) {
  let disposed=false, map, ready=false, timeout, resizeObserver, failed=false, hadTileError=false, pendingBusinessFocus=null;
  const businessLayers=['impact-entrance','impact-entrance-label','impact-hit'],previewClicks=new WeakSet();
  const businessFeature=id=>overlay.features.find(item=>item.properties.businessId===id&&item.properties.type==='entrance'&&item.geometry.type==='Point');
  const businessHit=event=>{
    if(disposed||!ready)return null;
    const hits=event.point?map.queryRenderedFeatures(event.point,{layers:businessLayers}):[];
    const features=[...hits,...(event.features||[])].map(item=>businessFeature(item.properties?.businessId)).filter(Boolean);
    return features.find(item=>item.properties.selected===true||item.properties.selected==='true')||features.find(item=>!item.properties.testRecord)||features[0]||null;
  };
  const controller={
    setOverlay(data,fit=false){if(disposed)return;overlay=data;if(ready){map.getSource('construction-overlay').setData(data);map.getSource('impact-endpoints').setData(endpointsFor(data));if(fit)controller.fitOverlay();}onBusinessMove();},
    previewBusiness(id,{pinned=true,focus=false}={}){
      if(disposed||!ready||!businessFeature(id))return false;
      const anchor=(currentBusinessId=id)=>{
        if(disposed||!ready)return null;
        const feature=businessFeature(currentBusinessId);if(!feature)return null;
        const point=map.project([...feature.geometry.coordinates]),rect=container.getBoundingClientRect();
        return {x:rect.left+point.x,y:rect.top+point.y,width:0,height:0};
      };
      onBusinessPreview(id,{anchor,pinned,focus});return true;
    },
    focusBusiness(id){
      if(disposed)return;
      if(!ready){pendingBusinessFocus=id;return;}
      pendingBusinessFocus=null;
      const feature=overlay.features.find(item=>item.properties.businessId===id&&item.geometry.type==='Point');
      if(!feature)return false;
      map.easeTo({center:feature.geometry.coordinates,zoom:Math.max(map.getZoom(),view==='satellite'?16:17),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:650});
      return true;
    },
    fitOverlay(){if(disposed||!ready||!overlay.features.length)return;const bounds=new window.maplibregl.LngLatBounds();const add=coordinates=>{if(typeof coordinates[0]==='number')bounds.extend(coordinates);else coordinates.forEach(add);};overlay.features.forEach(feature=>add(feature.geometry.coordinates));map.fitBounds(bounds,{padding:70,maxZoom:view==='satellite'?16:18,pitch:view==='satellite'?52:0,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:650});},
    setInformation(ids){if(disposed)return;informationIds=ids;if(ready)map.setFilter('route-information',['in',['get','id'],['literal',ids]]);},
    dispose(){if(disposed)return;disposed=true;clearTimeout(timeout);resizeObserver?.disconnect();if(map){if(ready)camera[view]={center:map.getCenter().toArray(),zoom:map.getZoom(),bearing:map.getBearing(),pitch:map.getPitch(),stationId:selected,source};map.remove();}},
    select(id,fly=true){
      if(disposed)return;
      selected=id;pendingBusinessFocus=null;
      if(!ready)return;
      map.setFilter('route-selected',['==',['get','id'],id]);
      const station=geographicStations.find(s=>s.id===id);
      if(station?.coordinates&&fly)map.easeTo({center:station.coordinates,zoom:Math.max(map.getZoom(),13),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:650});
    },
    fit(){if(disposed||!map)return;const bounds=new window.maplibregl.LngLatBounds();geographicStations.forEach(s=>s.coordinates&&bounds.extend(s.coordinates));geographicRoute.features.forEach(feature=>feature.geometry.coordinates.forEach(point=>bounds.extend(point)));map.fitBounds(bounds,{padding:60,pitch:view==='satellite'?52:0,bearing:view==='satellite'?-12:0,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:750,maxZoom:12});},
  };
  // Return the disposable controller before loading, so switching views cancels setup.
  (async()=>{
    try {
      const ml=await loadLibrary();
      if(disposed)return;
      const savedCamera=camera[view];
      // A language change keeps the current view; a different place or data mode does not.
      const matchesContext=()=>savedCamera?.stationId===selected&&savedCamera?.source===source;
      const restoreCamera=matchesContext();
      const shouldFocusStation=()=>focusSelectedOnLoad||(Boolean(savedCamera)&&!overlay.features.length);
      const focusStation=!restoreCamera&&shouldFocusStation()?geographicStations.find(station=>station.id===selected&&station.coordinates):null;
      const cameraOptions=restoreCamera?{center:savedCamera.center,zoom:savedCamera.zoom,bearing:savedCamera.bearing,pitch:savedCamera.pitch}:{};
      const style=view==='satellite'?structuredClone(satelliteStyle):'https://tiles.openfreemap.org/styles/positron';
      if(view==='satellite')style.sources.terrain.attribution=`${r.terrainAttribution} ${style.sources.terrain.attribution}`;
      map=new ml.Map({
        container,style,
        center:[100.29,5.335],zoom:10.7,pitch:view==='satellite'?52:0,bearing:view==='satellite'?-12:0,
        ...(focusStation ? {center:focusStation.coordinates,zoom:13} : {}),
        ...cameraOptions,maxZoom:view==='satellite'?16:18,minZoom:8,
        attributionControl:false,renderWorldCopies:false,
        locale:{'NavigationControl.ZoomIn':r.zoomIn,'NavigationControl.ZoomOut':r.zoomOut,'NavigationControl.ResetBearing':r.reset,'AttributionControl.ToggleAttribution':r.sources},
      });
      map.getCanvas().setAttribute('aria-label',r.mapLabel);
      if(typeof ResizeObserver!=='undefined'){
        resizeObserver=new ResizeObserver(()=>{if(!disposed)map.resize();});
        resizeObserver.observe(container);
      }
      map.addControl(new ml.NavigationControl({visualizePitch:true}),'top-right');
      map.addControl(new ml.AttributionControl({compact:false}),'bottom-right');
      map.addControl(new ml.ScaleControl({maxWidth:90,unit:'metric'}),'bottom-left');
      timeout=setTimeout(()=>{if(!disposed&&!ready){failed=true;onStatus('error');}},20000);
      map.on('error',()=>{hadTileError=true;if(!disposed)onStatus(ready?'partial':failed?'error':'loading');});
      for(const event of ['move','resize'])map.on(event,()=>{if(!disposed)onBusinessMove();});
      map.on('load',()=>{
        if(disposed)return;
        clearTimeout(timeout);
        map.addSource('mutiara-route',{type:'geojson',data:geographicRoute});
        map.addLayer({id:'route-casing',type:'line',source:'mutiara-route',paint:{'line-color':'#fff','line-width':7,'line-opacity':.85}});
        map.addLayer({id:'route-line',type:'line',source:'mutiara-route',filter:['!=',['get','accuracy'],'EIA-map-digitized-reference'],paint:{'line-color':view==='satellite'?'#ffe25b':'#0074a1','line-width':3,'line-dasharray':[3,1.4]}});
        map.addLayer({id:'route-eia',type:'line',source:'mutiara-route',filter:['==',['get','accuracy'],'EIA-map-digitized-reference'],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':view==='satellite'?'#ffe25b':'#0074a1','line-width':4}});
        map.addSource('mutiara-stations',{type:'geojson',data:{type:'FeatureCollection',features:geographicStations.filter(s=>s.coordinates).map(s=>({type:'Feature',properties:{id:s.id},geometry:{type:'Point',coordinates:s.coordinates}}))}});
        map.addLayer({id:'route-stations',type:'circle',source:'mutiara-stations',paint:{'circle-color':'#fff','circle-radius':['interpolate',['linear'],['zoom'],10,4,14,8],'circle-stroke-color':view==='satellite'?'#324d56':'#6d7d84','circle-stroke-width':2}});
        map.addLayer({id:'route-selected',type:'circle',source:'mutiara-stations',filter:['==',['get','id'],selected],paint:{'circle-color':'#fff','circle-radius':10,'circle-stroke-color':'#f1c927','circle-stroke-width':5}});
        map.addLayer({id:'route-information',type:'circle',source:'mutiara-stations',filter:['in',['get','id'],['literal',informationIds]],paint:{'circle-color':'#a65420','circle-radius':5,'circle-stroke-color':'#fff','circle-stroke-width':2,'circle-translate':[9,-9]}});
        map.addLayer({id:'route-labels',type:'symbol',source:'mutiara-stations',minzoom:11.6,layout:{'text-field':['get','id'],'text-font':['Noto Sans Regular'],'text-size':12,'text-offset':[0,1.5],'text-anchor':'top'},paint:{'text-color':view==='satellite'?'#fff':'#1c414f','text-halo-color':view==='satellite'?'#183943':'#fff','text-halo-width':2}});
        map.addSource('construction-overlay',{type:'geojson',data:overlay,attribution:`${r.routeGeometryAttribution} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors · ODbL</a>`});
        map.addSource('impact-endpoints',{type:'geojson',data:endpointsFor(overlay)});
        map.addLayer({id:'impact-hoarding-fill',type:'fill',source:'construction-overlay',filter:['==',['geometry-type'],'Polygon'],paint:{'fill-color':'#be5235','fill-opacity':.32}});
        map.addLayer({id:'impact-hoarding-edge',type:'line',source:'construction-overlay',filter:['==',['geometry-type'],'Polygon'],paint:{'line-color':'#9a3a24','line-width':3,'line-dasharray':[2,1]}});
        map.addLayer({id:'impact-path-casing',type:'line',source:'construction-overlay',filter:['==',['geometry-type'],'LineString'],paint:{'line-color':'#fff','line-width':9,'line-opacity':.95}});
        map.addLayer({id:'impact-detour',type:'line',source:'construction-overlay',filter:['==',['get','type'],'detour'],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#ac6400','line-width':5}});
        map.addLayer({id:'impact-pedestrian',type:'line',source:'construction-overlay',filter:['==',['get','type'],'pedestrian'],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#087f81','line-width':5,'line-dasharray':[1,1]}});
        map.addLayer({id:'impact-direction',type:'symbol',source:'construction-overlay',filter:['==',['get','type'],'detour'],layout:{'symbol-placement':'line','symbol-spacing':100,'text-field':'›','text-font':['Noto Sans Regular'],'text-size':25,'text-keep-upright':false,'text-rotation-alignment':'map','text-allow-overlap':true},paint:{'text-color':'#704000','text-halo-color':'#fff','text-halo-width':1.5}});
        map.addLayer({id:'impact-endpoint-dot',type:'circle',source:'impact-endpoints',paint:{'circle-radius':11,'circle-color':'#254a5c','circle-stroke-color':'#fff','circle-stroke-width':2}});
        map.addLayer({id:'impact-endpoint-label',type:'symbol',source:'impact-endpoints',layout:{'text-field':['get','label'],'text-font':['Noto Sans Regular'],'text-size':12,'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':'#fff'}});
        map.addLayer({id:'impact-corridor',type:'line',source:'construction-overlay',filter:['==',['get','type'],'corridor'],paint:{'line-color':'#9a6927','line-width':5,'line-dasharray':[3,2]}});
        map.addLayer({id:'impact-hit',type:'circle',source:'construction-overlay',filter:['==',['get','type'],'entrance'],paint:{'circle-radius':22,'circle-color':'transparent'}});
        map.addLayer({id:'impact-entrance',type:'circle',source:'construction-overlay',filter:['==',['get','type'],'entrance'],layout:{'circle-sort-key':['case',['boolean',['get','selected'],false],1,0]},paint:{'circle-radius':['case',['boolean',['get','selected'],false],13,8],'circle-color':'#755398','circle-stroke-color':'#fff','circle-stroke-width':3}});
        map.addLayer({id:'impact-entrance-label',type:'symbol',source:'construction-overlay',filter:['==',['get','type'],'entrance'],layout:{'text-field':['get','label'],'symbol-sort-key':['case',['boolean',['get','selected'],false],0,1],'text-font':['Noto Sans Regular'],'text-size':13,'text-offset':[0,1.4],'text-anchor':'top'},paint:{'text-color':'#654581','text-halo-color':'#fff','text-halo-width':2}});
        for(const layer of ['impact-hoarding-fill','impact-detour','impact-pedestrian','impact-corridor']){
          map.on('click',layer,event=>{if(disposed||businessHit(event))return;const feature=event.features?.find(item=>item.properties?.selected===true||item.properties?.selected==='true')||event.features?.[0];if(feature&&!feature.properties?.businessId)onFeature(feature.properties);});
          map.on('mouseenter',layer,()=>{if(!disposed)map.getCanvas().style.cursor='pointer';});
          map.on('mouseleave',layer,()=>{if(!disposed)map.getCanvas().style.cursor='';});
        }
        for(const layer of businessLayers){
          map.on('mouseenter',layer,event=>{if(disposed||!matchMedia('(hover: hover)').matches)return;map.getCanvas().style.cursor='pointer';const feature=businessHit(event);if(feature)controller.previewBusiness(feature.properties.businessId,{pinned:false});});
          map.on('mouseleave',layer,()=>{if(disposed||!matchMedia('(hover: hover)').matches)return;map.getCanvas().style.cursor='';onBusinessLeave();});
          map.on('click',layer,event=>{
            if(disposed)return;
            const feature=businessHit(event),key=event.originalEvent||event;
            if(!feature||previewClicks.has(key))return;
            previewClicks.add(key);controller.previewBusiness(feature.properties.businessId);
          });
        }
        map.on('click','route-stations',event=>{if(disposed||businessHit(event))return;const id=event.features?.[0]?.properties?.id;if(id)onSelect(id);});
        map.on('mouseenter','route-stations',()=>{if(!disposed)map.getCanvas().style.cursor='pointer';});
        map.on('mouseleave','route-stations',()=>{if(!disposed)map.getCanvas().style.cursor='';});
        ready=true;onStatus(hadTileError?'partial':'ready');
        const focusedPending=pendingBusinessFocus?controller.focusBusiness(pendingBusinessFocus):false;
        if(!focusedPending&&(!restoreCamera||!matchesContext())){
          const canFocus=shouldFocusStation()&&geographicStations.some(station=>station.id===selected&&station.coordinates);
          const selectedEntrance=overlay.features.find(item=>item.properties.selected&&item.properties.type==='entrance');
          if(selectedEntrance)controller.focusBusiness(selectedEntrance.properties.businessId);
          else if(canFocus){if(focusStation?.id!==selected)controller.select(selected);}
          else if(overlay.features.length)controller.fitOverlay();else controller.fit();
        }
      });
    } catch { if(!disposed)onStatus('error'); }
  })();
  return controller;
}
