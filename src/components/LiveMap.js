import React, { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

function buildHtml(markers, center, zoom) {
  const safeMarkers = JSON.stringify(Array.isArray(markers) ? markers : []);
  const safeCenter = JSON.stringify(center || { latitude: 22.8, longitude: 87.3 });
  const safeZoom = Number.isFinite(zoom) ? zoom : 13;
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; background: #eaf5e9; }
  .leaflet-container { font-family: -apple-system, Roboto, sans-serif; }
  .pin-wrap { display: flex; align-items: flex-end; justify-content: center; }
  .pin {
    width: 20px; height: 20px; border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg); border: 2px solid #fff;
    box-shadow: 0 1px 5px rgba(0,0,0,0.35);
  }
  .leaflet-popup-content { font-size: 12px; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  var markers = ${safeMarkers};
  var center = ${safeCenter};
  var zoom = ${safeZoom};
  var map = L.map('map', { zoomControl: true, attributionControl: true }).setView([center.latitude, center.longitude], zoom);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  var group = [];
  (markers || []).forEach(function (m) {
    if (typeof m.latitude !== 'number' || typeof m.longitude !== 'number') return;
    var color = m.color || '#059669';
    var icon = L.divIcon({
      className: 'pin-wrap',
      html: '<div class="pin" style="background:' + color + '"></div>',
      iconSize: [20, 20],
      iconAnchor: [10, 20]
    });
    var marker = L.marker([m.latitude, m.longitude], { icon: icon }).addTo(map);
    if (m.label) marker.bindPopup(m.label);
    group.push(marker);
  });
  if (group.length > 1) {
    map.fitBounds(group.map(function (m) { return m.getLatLng(); }), { padding: [46, 46], maxZoom: 15 });
  } else if (group.length === 1) {
    map.setView(group[0].getLatLng(), Math.max(zoom, 14));
  }
  setTimeout(function () { map.invalidateSize(); }, 300);
</script>
</body>
</html>`;
}

export default function LiveMap({ markers, center, height = 260, zoom = 13 }) {
  const html = useMemo(() => buildHtml(markers, center, zoom), [markers, center, zoom]);
  return (
    <View style={[styles.container, { height }]}>
      <WebView
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        androidLayerType="hardware"
        setSupportMultipleWindows={false}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator size="small" color="#059669" />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', backgroundColor: '#eaf5e9', overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: 'transparent' },
  loading: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eaf5e9' }
});