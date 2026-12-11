// Map style: bright "Leonida" palette over OpenStreetMap vector tiles (OpenFreeMap, OpenMapTiles schema).
window.MAP_STYLE = (function () {
  const C = {
    land: '#dcdee8', urban: '#cfd2df', water: '#36b5dc', shallow: '#62cbe6',
    park: '#9fd99a', wood: '#86cf8a', sand: '#f3d77f', road: '#ffffff',
    roadCase: '#bfc3d3', hw: '#f6e7a1', hwCase: '#d9c36d', building: '#7ea6ec',
    rail: '#a9aec0', label: '#2a2f45', halo: '#ffffff', airport: '#d5d0ea'
  };
  const roadW = (base) => ['interpolate', ['exponential', 1.6], ['zoom'], 10, base * 0.4, 14, base * 2, 18, base * 9];
  const isHW = ['match', ['get', 'class'], ['motorway', 'trunk'], true, false];
  const major = ['match', ['get', 'class'], ['primary', 'secondary'], true, false];
  const minor = ['match', ['get', 'class'], ['tertiary', 'minor', 'service', 'track'], true, false];
  const font = (b) => [b ? 'Noto Sans Bold' : 'Noto Sans Regular'];

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': C.land } },
      { id: 'urban', type: 'fill', source: 'omt', 'source-layer': 'landuse',
        filter: ['match', ['get', 'class'], ['residential', 'commercial', 'industrial', 'retail', 'neighbourhood', 'suburb', 'quarter'], true, false],
        paint: { 'fill-color': C.urban } },
      { id: 'airport', type: 'fill', source: 'omt', 'source-layer': 'aeroway', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': C.airport } },
      { id: 'grass', type: 'fill', source: 'omt', 'source-layer': 'landcover',
        filter: ['match', ['get', 'class'], ['grass', 'farmland', 'wetland'], true, false], paint: { 'fill-color': C.park, 'fill-opacity': 0.7 } },
      { id: 'wood', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': C.wood } },
      { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': C.park } },
      { id: 'sport', type: 'fill', source: 'omt', 'source-layer': 'landuse',
        filter: ['match', ['get', 'class'], ['pitch', 'stadium', 'cemetery', 'garden', 'playground'], true, false], paint: { 'fill-color': C.park } },
      { id: 'sand', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'sand'], paint: { 'fill-color': C.sand } },
      { id: 'beach', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['==', ['get', 'class'], 'beach'], paint: { 'fill-color': C.sand } },
      { id: 'water-edge', type: 'line', source: 'omt', 'source-layer': 'water', paint: { 'line-color': C.shallow, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 15, 10], 'line-blur': 4 } },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': C.water, 'fill-translate': [0, 0] } },
      { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': C.water, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 16, 5] } },

      { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11, filter: ['==', ['get', 'class'], 'rail'],
        paint: { 'line-color': C.rail, 'line-width': 1.4, 'line-dasharray': [3, 2] } },
      { id: 'minor-case', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 13, filter: minor,
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.roadCase, 'line-width': roadW(1.1), 'line-gap-width': 0 } },
      { id: 'minor', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 12, filter: minor,
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.road, 'line-width': roadW(0.85) } },
      { id: 'major', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 8, filter: major,
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.road, 'line-width': roadW(1.5) } },
      { id: 'hw-case', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 5, filter: isHW,
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.hwCase, 'line-width': roadW(2.4) } },
      { id: 'hw', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 5, filter: isHW,
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.hw, 'line-width': roadW(1.9) } },

      { id: 'buildings', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 14,
        paint: {
          'fill-extrusion-color': C.building,
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.92
        } },

      { id: 'road-names', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14,
        layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': font(false), 'text-size': 11 },
        paint: { 'text-color': '#6b7088', 'text-halo-color': C.halo, 'text-halo-width': 1.5 } },
      { id: 'water-names', type: 'symbol', source: 'omt', 'source-layer': 'water_name',
        layout: { 'text-field': ['get', 'name'], 'text-font': font(false), 'text-size': 13 },
        paint: { 'text-color': '#0f6f93', 'text-halo-color': 'rgba(255,255,255,.5)', 'text-halo-width': 1 } },
      { id: 'places-minor', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: ['match', ['get', 'class'], ['suburb', 'neighbourhood', 'quarter', 'village', 'hamlet'], true, false], minzoom: 11,
        layout: { 'text-field': ['get', 'name'], 'text-font': font(true), 'text-size': 13, 'text-transform': 'none' },
        paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 2 } },
      { id: 'places-major', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: ['match', ['get', 'class'], ['city', 'town'], true, false],
        layout: { 'text-field': ['get', 'name'], 'text-font': font(true), 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 13, 12, 20] },
        paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 2.4 } }
    ]
  };
})();
