import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import { getSoftShadow } from '@/theme/tokens';
import { PlaceItem } from '@/types/journal';

interface LeafletMapProps {
  mode: 'picker' | 'overview';
  height?: number;
  selectedLat?: number;
  selectedLng?: number;
  focusNonce?: number;
  places?: PlaceItem[];
  onPickLocation?: (lat: number, lng: number) => void;
  onSelectPlace?: (placeId: string) => void;
  onDirections?: (placeId: string) => void;
}

const DEFAULT_LAT = 10.7769;
const DEFAULT_LNG = 106.7009;

function buildMapHtml(params: {
  mode: 'picker' | 'overview';
  lat: number;
  lng: number;
  places: {
    id: string;
    name: string;
    category: string;
    rating: number;
    address: string;
    lat: number;
    lng: number;
    isFavorite: boolean;
  }[];
}): string {
  const safePlaces = JSON.stringify(params.places).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; font-family: -apple-system, BlinkMacSystemFont, 'Quicksand', sans-serif; background: #FFF5F8; }
    .love-pin {
      width: 34px; height: 34px;
      background: #EC4899;
      border: 3px solid #fff;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      box-shadow: 0 3px 10px rgba(236,72,153,0.45);
      display: flex; align-items: center; justify-content: center;
    }
    .love-pin span {
      transform: rotate(45deg);
      color: #fff; font-size: 14px; line-height: 1;
    }
    .love-pin.fav { background: #E11D48; }
    .user-loc-wrap {
      position: relative; width: 28px; height: 28px;
      display: flex; align-items: center; justify-content: center;
    }
    .user-loc-pulse {
      position: absolute; width: 28px; height: 28px;
      border-radius: 50%;
      background: rgba(59, 130, 246, 0.28);
      animation: locPulse 1.8s ease-out infinite;
    }
    .user-loc-dot {
      position: relative; width: 14px; height: 14px;
      border-radius: 50%;
      background: #2563EB;
      border: 2.5px solid #fff;
      box-shadow: 0 2px 6px rgba(37, 99, 235, 0.55);
    }
    @keyframes locPulse {
      0% { transform: scale(0.5); opacity: 0.9; }
      100% { transform: scale(1.65); opacity: 0; }
    }
    .popup-card { min-width: 170px; padding: 2px; }
    .popup-title { font-weight: 700; font-size: 14px; color: #4A1D34; margin-bottom: 4px; }
    .popup-meta { font-size: 11px; color: #835269; margin-bottom: 6px; }
    .popup-addr { font-size: 11px; color: #6B4C5B; margin-bottom: 8px; line-height: 1.3; }
    .popup-actions { display: flex; gap: 6px; }
    .popup-btn {
      flex: 1; border: none; border-radius: 999px; padding: 6px 10px;
      font-size: 11px; font-weight: 700; cursor: pointer;
      text-decoration: none; text-align: center; display: inline-block;
    }
    .btn-detail { background: #EC4899; color: #fff; }
    .btn-dir { background: #FCE7F3; color: #DB2777; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    function post(payload) {
      var msg = JSON.stringify(payload);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent) {
        window.parent.postMessage(msg, '*');
      }
    }

    function escapeHtml(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    var heartIcon = function(fav) {
      return L.divIcon({
        className: '',
        html: '<div class="love-pin ' + (fav ? 'fav' : '') + '"><span>♥</span></div>',
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        popupAnchor: [0, -30]
      });
    };

    var userIcon = L.divIcon({
      className: '',
      html: '<div class="user-loc-wrap"><div class="user-loc-pulse"></div><div class="user-loc-dot"></div></div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    var map = L.map('map').setView([${params.lat}, ${params.lng}], 14);
    var primaryLayer = L.tileLayer(
      'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=vi',
      {
        subdomains: ['0', '1', '2', '3'],
        maxZoom: 20,
        attribution: '&copy; Google Maps'
      }
    ).addTo(map);

    var tileErrors = 0;
    var fallbackAdded = false;
    primaryLayer.on('tileerror', function() {
      tileErrors += 1;
      if (tileErrors > 2 && !fallbackAdded) {
        fallbackAdded = true;
        L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
          {
            maxZoom: 19,
            attribution: '&copy; Esri'
          }
        ).addTo(map);
      }
    });

    var userMarker = null;
    var pickerMarker = null;

    window.__setUserLocation = function(lat, lng) {
      if (typeof lat !== 'number' || typeof lng !== 'number') return;
      if (userMarker) {
        userMarker.setLatLng([lat, lng]);
      } else {
        userMarker = L.marker([lat, lng], { icon: userIcon, zIndexOffset: 900 })
          .addTo(map)
          .bindPopup('<div class="popup-card"><div class="popup-title">Bạn đang ở đây 💕</div></div>');
      }
      if ('${params.mode}' === 'picker' && pickerMarker) {
        pickerMarker.setLatLng([lat, lng]);
        post({ type: 'locationSelected', lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
      }
      map.flyTo([lat, lng], 16, { duration: 0.9 });
    };

    if ('${params.mode}' === 'picker') {
      pickerMarker = L.marker([${params.lat}, ${params.lng}], {
        draggable: true,
        icon: heartIcon(true)
      }).addTo(map);

      pickerMarker.on('dragend', function(e) {
        var pos = e.target.getLatLng();
        post({ type: 'locationSelected', lat: Number(pos.lat.toFixed(6)), lng: Number(pos.lng.toFixed(6)) });
      });

      map.on('click', function(e) {
        var lat = Number(e.latlng.lat.toFixed(6));
        var lng = Number(e.latlng.lng.toFixed(6));
        pickerMarker.setLatLng([lat, lng]);
        post({ type: 'locationSelected', lat: lat, lng: lng });
      });
    } else {
      var places = ${safePlaces};
      var bounds = [];
      places.forEach(function(p) {
        if (typeof p.lat !== 'number' || typeof p.lng !== 'number') return;
        bounds.push([p.lat, p.lng]);
        var stars = '★'.repeat(Math.max(0, Math.min(5, p.rating || 0)));
        var dirUrl = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(p.lat + ',' + p.lng);
        var popupHtml =
          '<div class="popup-card">' +
            '<div class="popup-title">' + escapeHtml(p.name) + '</div>' +
            '<div class="popup-meta">' + escapeHtml(p.category) + (stars ? ' · ' + stars : '') + '</div>' +
            (p.address ? '<div class="popup-addr">' + escapeHtml(p.address) + '</div>' : '') +
            '<div class="popup-actions">' +
              '<button class="popup-btn btn-detail" onclick="window.__selectPlace(\\'' + escapeHtml(p.id) + '\\')">Chi tiết</button>' +
              '<a class="popup-btn btn-dir" href="' + dirUrl + '" target="_blank" rel="noopener noreferrer">Chỉ đường</a>' +
            '</div>' +
          '</div>';
        L.marker([p.lat, p.lng], { icon: heartIcon(p.isFavorite) })
          .addTo(map)
          .bindPopup(popupHtml);
      });
      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
      }
      window.__selectPlace = function(id) {
        post({ type: 'selectPlace', id: id });
      };
      window.__directions = function(id) {
        post({ type: 'directions', id: id });
      };
    }

    window.__setCenter = function(lat, lng) {
      if (typeof lat !== 'number' || typeof lng !== 'number') return;
      if (pickerMarker) pickerMarker.setLatLng([lat, lng]);
      map.flyTo([lat, lng], 16, { duration: 0.8 });
    };

    window.addEventListener('message', function(ev) {
      try {
        var d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        if (!d) return;
        if (d.type === 'setCenter' && typeof d.lat === 'number' && typeof d.lng === 'number') {
          window.__setCenter(d.lat, d.lng);
        } else if (d.type === 'setUserLocation' && typeof d.lat === 'number' && typeof d.lng === 'number') {
          window.__setUserLocation(d.lat, d.lng);
        }
      } catch(err) {}
    });

    setTimeout(function() {
      map.invalidateSize();
    }, 250);
  </script>
</body>
</html>`;
}

export function LeafletMap({
  mode,
  height = 280,
  selectedLat,
  selectedLng,
  focusNonce = 0,
  places = [],
  onPickLocation,
  onSelectPlace,
  onDirections,
}: LeafletMapProps) {
  const { colors, fonts, isDark, radii } = useTheme();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const webViewRef = useRef<{ injectJavaScript: (script: string) => void } | null>(null);

  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const initialLat = selectedLat ?? DEFAULT_LAT;
  const initialLng = selectedLng ?? DEFAULT_LNG;

  const pinKey = useMemo(
    () =>
      mode === 'overview'
        ? places
            .filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number')
            .map((p) => `${p.id}:${p.lat}:${p.lng}:${p.isFavorite}:${p.name}`)
            .join('|')
        : 'picker',
    [mode, places]
  );

  useEffect(() => {
    if (!focusNonce || typeof selectedLat !== 'number' || typeof selectedLng !== 'number') return;
    if (Platform.OS === 'web') {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ type: 'setCenter', lat: selectedLat, lng: selectedLng }),
        '*'
      );
    } else {
      webViewRef.current?.injectJavaScript(
        `window.__setCenter && window.__setCenter(${selectedLat}, ${selectedLng}); true;`
      );
    }
  }, [focusNonce, selectedLat, selectedLng]);

  const html = useMemo(() => {
    const mapped = places
      .filter(
        (p): p is PlaceItem & { lat: number; lng: number } =>
          typeof p.lat === 'number' && typeof p.lng === 'number'
      )
      .map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        rating: p.rating,
        address: p.address ?? '',
        lat: p.lat,
        lng: p.lng,
        isFavorite: p.isFavorite,
      }));
    return buildMapHtml({
      mode,
      lat: initialLat,
      lng: initialLng,
      places: mapped,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, pinKey]);

  const handlePayload = (raw: string) => {
    try {
      const data = JSON.parse(raw) as {
        type?: string;
        lat?: number;
        lng?: number;
        id?: string;
      };
      if (
        data.type === 'locationSelected' &&
        typeof data.lat === 'number' &&
        typeof data.lng === 'number'
      ) {
        onPickLocation?.(data.lat, data.lng);
      } else if (data.type === 'selectPlace' && data.id) {
        onSelectPlace?.(data.id);
      } else if (data.type === 'directions' && data.id) {
        onDirections?.(data.id);
      }
    } catch {
      // Ignore unrelated postMessage events
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const listener = (event: MessageEvent) => {
      if (typeof event.data === 'string') {
        handlePayload(event.data);
      }
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  });

  const handleLocateMe = () => {
    setLocError(null);
    const geo = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
    if (!geo) {
      setLocError('Không thể lấy vị trí hiện tại. Hãy bật quyền định vị!');
      return;
    }

    setLocating(true);
    geo.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));

        if (Platform.OS === 'web') {
          iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ type: 'setUserLocation', lat, lng }),
            '*'
          );
        } else {
          webViewRef.current?.injectJavaScript(
            `window.__setUserLocation && window.__setUserLocation(${lat}, ${lng}); true;`
          );
        }

        if (mode === 'picker') {
          onPickLocation?.(lat, lng);
        }
      },
      () => {
        setLocating(false);
        setLocError('Không thể lấy vị trí hiện tại. Hãy bật quyền định vị!');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  return (
    <View style={[styles.container, { height }]}>
      {Platform.OS === 'web' ? (
        React.createElement('iframe', {
          ref: iframeRef,
          srcDoc: html,
          title: 'Love Journal Map',
          style: {
            width: '100%',
            height: '100%',
            border: 'none',
            borderRadius: 16,
          },
        })
      ) : (
        <WebView
          ref={(instance: unknown) => {
            webViewRef.current = instance as { injectJavaScript: (script: string) => void } | null;
          }}
          source={{ html, baseUrl: 'https://lovejournal.app' }}
          style={styles.webview}
          onMessage={(e: WebViewMessageEvent) => handlePayload(e.nativeEvent.data)}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
        />
      )}

      <Pressable
        onPress={handleLocateMe}
        accessibilityLabel="Vị trí hiện tại"
        style={({ pressed }) => [
          styles.locateBtn,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            opacity: pressed ? 0.8 : 1,
          },
          getSoftShadow(isDark, 'sm'),
        ]}
      >
        {locating ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Ionicons name="locate" size={20} color={colors.primaryDark} />
        )}
      </Pressable>

      {locError ? (
        <Pressable
          onPress={() => setLocError(null)}
          style={[
            styles.errorPill,
            {
              backgroundColor: colors.dangerSoft,
              borderColor: colors.danger,
              borderRadius: radii.full,
            },
          ]}
        >
          <Ionicons name="alert-circle" size={14} color={colors.danger} />
          <Text style={[styles.errorText, { color: colors.danger, fontFamily: fonts.semibold }]}>
            {locError}
          </Text>
          <Ionicons name="close" size={14} color={colors.danger} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  locateBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorPill: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  errorText: {
    flexShrink: 1,
    fontSize: 11,
  },
});
