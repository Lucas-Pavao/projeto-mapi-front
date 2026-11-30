import type { MapMouseEvent } from 'maplibre-gl';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Map, MapControls, MapMarker, MarkerContent, MapCircle } from '@/components/ui/map';
import type { MapRef } from '@/components/ui/map';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useIsCompactMap } from '@/hooks/useMediaQuery';
import { useTokenColor } from '@/lib/tokens';
import { LivePanel } from './LivePanel';
import { RainTideCard } from './RainTideCard';
import { TideMarker } from './TideMarker';
import { MobileMapa } from './MobileMapa';
import { MobilePointSheet } from './MobilePointSheet';
import { MobileReportFlow } from './MobileReportFlow';
import { useMapOverview } from '../hooks/useMapOverview';
import { sortPoints } from '../utils/overview';
import { SensorDetailCard } from './SensorDetailCard';
import { ReportFloodModal } from './ReportFloodModal';
import { useMapData } from '../hooks/useMapData';
import { useMapInteractions } from '../hooks/useMapInteractions';
import { useFloodPointStatus } from '../hooks/useFloodPointStatus';
import { useFloodReporting } from '../hooks/useFloodReporting';
import { useMapEscape } from '../hooks/useMapEscape';
import { useMapSheetFocus } from '../hooks/useMapSheetFocus';
import { useMapLive } from '../hooks/useMapLive';
import { hasRole, parseRole } from '@/lib/roles';
import { useNotices } from '@/hooks/useNotices';
import { NoticeRegion } from '@/components/ui/notice-region';
import { ApiErrorBanner, EmptyDataNotice } from './ApiStatusBanner';
import { TerrainControl } from './TerrainControl';
import { MapCardsDock, MapCardsLayer } from '../cards/components/MapCards';
import { useMapCards } from '../cards/hooks/useMapCards';
import { anyCardOpen, oppositeSide } from '../cards/utils/cardsState';
import { riverState } from '../utils/overview';
import { resolveCanonical, stationAnchors } from '../cards/utils/stationResolve';
import { useCanonicalStations } from '@/features/sensors/hooks/useStations';
import { TerrainLayer } from './TerrainLayer';
import { LocationInitializer } from './LocationInitializer';
import { MapLayerPanel } from './MapLayerPanel';
import { MapLoadingOverlay } from './MapLoadingOverlay';
import { SensorMarkers } from './SensorMarkers';
import { MapAlertLegend } from './MapAlertLegend';
import { MeasuredRainLegendControl } from './MeasuredRainLegendControl';
import { FloodPointMarkers } from './FloodPointMarkers';
import { MapSelectionPopups } from './MapSelectionPopups';
import { DEFAULT_ACTIVE_LAYERS, MEASURED_RAIN_LAYER, filterFloodPointsForMap, filterSensorsForMap } from '../utils/layers';
import { withoutCanonicalDuplicates } from '../utils/measuredRain';
import { useMeasuredRainLayer } from '../hooks/useMeasuredRainLayer';
import { MeasuredRainLayer } from './MeasuredRainLayer';
import { SimulacaoPanel } from '@/features/simulacao/components/SimulacaoPanel';
import { collectNearbySensorIds } from '../utils/nearbySensors';
import { useOfficialWarnings } from '@/features/warnings/hooks/useOfficialWarnings';
import { PanelHoje } from '@/features/horizontes/components/PanelHoje';
import { countByLevel } from '@/features/alagamento/utils/alagamentoText';
import type { TerrainStatus } from '../utils/terrain';
import type { SensorResponseDTO, FloodPointResponseDTO } from '../types';

/** Foco do mapa num ponto/sensor: voo suave até a coordenada. */
type FlyTo = (lng: number, lat: number, zoom: number, duration?: number) => void;

/**
 * Tela do mapa de monitoramento. Contêiner: junta dados (useMapData), seleção (useMapInteractions),
 * relatos (useFloodReporting) e compõe os componentes de apresentação.
 */
export const MapView: React.FC = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isMobile = useIsCompactMap();
  const { sensors, floodPoints, isLoading, isRefreshing, hasError, lastSuccessAt, refetch } = useMapData();
  const { notices, notify, dismiss } = useNotices();
  const {
    selectedSensorId,
    selectedFloodPointId,
    selectedSensor,
    selectedFloodPoint,
    showDetailCard,
    setShowDetailCard,
    locationInfo,
    floodPointStatus,
    setFloodPointStatus,
    sensorStatus,
    isFetchingStatus,
    setIsFetchingStatus,
    handleSensorClick,
    handleFloodPointClick,
    closePopups,
  } = useMapInteractions(sensors, floodPoints);

  // Cards do mapa (um por vez): ponto, análise, estação, rio e local; URL ?ponto&aba e ?local.
  const cards = useMapCards();
  const location = useMemo(() => (cards.state.location ? { lat: cards.state.location.lat, lng: cards.state.location.lon } : null), [cards.state.location]);
  const closeEverything = useCallback(() => { closePopups(); cards.closeAll(); }, [closePopups, cards]);

  const [activeLayers, setActiveLayers] = useState<string[]>([...DEFAULT_ACTIVE_LAYERS]);
  const [showTerrain, setShowTerrain] = useState(false);
  const [terrainStatus, setTerrainStatus] = useState<TerrainStatus>('off');
  // Ferramentas do mapa (desktop): um painel aberto por vez (camadas, terreno ou legenda da chuva).
  type MapTool = 'layers' | 'terrain' | 'rain' | 'simulacao';
  const [openTool, setOpenTool] = useState<MapTool | null>(null);
  const toolProps = (tool: MapTool) => ({
    open: openTool === tool,
    onOpenChange: (v: boolean) => setOpenTool(v ? tool : null),
  });
  // Relato em etapas do celular; `point` é o ponto crítico de onde partiu (posição de reserva).
  const [wizard, setWizard] = useState<{ point?: FloodPointResponseDTO } | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const mapRef = useRef<MapRef>(null);
  const flyTo = useCallback<FlyTo>((lng, lat, zoom, duration) => {
    mapRef.current?.flyTo(duration === undefined ? { center: [lng, lat], zoom } : { center: [lng, lat], zoom, duration });
  }, []);

  const reporting = useFloodReporting({ notify });

  // Esc fecha o card de cima (estação, depois painel, depois o resto); sem card aberto, limpa a seleção de sensor/ponto.
  const escapeCards = useCallback(() => {
    if (anyCardOpen(cards.state)) cards.escape();
    else closePopups();
  }, [cards, closePopups]);
  // Sem nenhum card aberto, o destaque do ponto selecionado também sai do mapa.
  useEffect(() => {
    if (!anyCardOpen(cards.state) && selectedFloodPointId !== undefined) closePopups();
  }, [cards.state, selectedFloodPointId, closePopups]);
  useMapEscape({
    blocked: showDetailCard || reporting.reportTarget !== null || wizard !== null,
    openTool,
    closeTool: useCallback(() => setOpenTool(null), []),
    closePopups: escapeCards,
  });

  // Status em tempo real quando um ponto crítico é selecionado
  useFloodPointStatus({ point: selectedFloodPoint, setStatus: setFloodPointStatus, setIsFetching: setIsFetchingStatus, notify });

  const toggleLayer = useCallback(
    (id: string) => setActiveLayers((prev) => (prev.includes(id) ? prev.filter((l) => l !== id) : [...prev, id])),
    [],
  );
  // Chuva medida (Cemaden): com a camada ligada, o pluviômetro ao vivo que já é apelido de uma estação canônica sai do mapa.
  const measuredOn = activeLayers.includes(MEASURED_RAIN_LAYER);
  const measured = useMeasuredRainLayer(measuredOn);
  // Estações canônicas (B1) + chuva medida: coordenadas para ancorar o card e apelidos para resolver o pluviômetro ao vivo.
  const canonical = useCanonicalStations();
  const anchors = useMemo(() => stationAnchors(canonical.data, measured.stations), [canonical.data, measured.stations]);
  const filteredSensorsForMap = useMemo(
    () => withoutCanonicalDuplicates(filterSensorsForMap(sensors, activeLayers), measured.aliasCodes),
    [sensors, activeLayers, measured.aliasCodes],
  );
  const filteredFloodPointsForMap = useMemo(() => filterFloodPointsForMap(floodPoints, activeLayers), [floodPoints, activeLayers]);

  // Highlighting logic
  const circleCenter = useMemo<[number, number] | null>(() => {
    // Só o local tocado ganha a zona de análise; o ponto crítico selecionado fica limpo, como no protótipo.
    return null;
  }, []);

  // Cores do paint do MapLibre vêm dos tokens em runtime e seguem tema e destaque.
  const primaryColor = useTokenColor('--primary', '#5cb8ff');
  const circleColor = primaryColor;

  // Celular: a folha inferior cobre até 70 vh; o mapa desloca o marcador para a área livre acima dela.
  const focusLat = selectedFloodPoint?.latitude ?? selectedSensor?.latitude ?? null;
  const focusLng = selectedFloodPoint?.longitude ?? selectedSensor?.longitude ?? null;
  useMapSheetFocus(mapRef, isMobile && focusLat != null && focusLng != null, focusLat, focusLng, selectedFloodPoint ? 640 : undefined);

  const nearbySensorIds = useMemo(
    () => collectNearbySensorIds({ locationInfo, floodPointStatus, selectedFloodPoint, sensorStatus }),
    [locationInfo, floodPointStatus, selectedFloodPoint, sensorStatus],
  );

  // Ao vivo (ADR 0012): contagem por risco e previsões novas; o pulso do marcador segue o alerta ativo (ADR 0011).
  const overview = useMapOverview();
  const isAdmin = hasRole(parseRole(user?.role), 'ADMIN');
  const { liveStatus, alagamentoBySlug, alagamentoFailed } = useMapLive({ isAdmin });

  // Lista "Sensores": estações unificadas com a chuva medida, mesmo com a camada de chuva medida desligada no mapa.
  const measuredAll = useMemo(() => measured.query.data?.stations ?? [], [measured.query.data]);
  const selectStation = useCallback(
    (canonicalId: string) => {
      closeEverything();
      cards.openStation(canonicalId);
      const a = anchors.find((x) => x.canonicalId === canonicalId);
      if (a?.lat != null && a?.lon != null) flyTo(a.lon, a.lat, 13.5, 1500);
    },
    [closeEverything, cards, anchors, flyTo],
  );

  const selectSensor = useCallback(
    (sensor: SensorResponseDTO) => {
      closeEverything();
      // Régua de rio: card próprio (RiverCard) no gerenciador; os demais sensores seguem com o popup de sensor.
      // Pluviômetro Cemaden que é apelido de uma canônica abre o StationCard pela canonicalId (flyTo na coordenada da canônica).
      const station = resolveCanonical(sensor, anchors);
      if (riverState(sensor.value, sensor) !== null) cards.openRiver(sensor.sensorId);
      else if (station) cards.openStation(station.canonicalId);
      else handleSensorClick(sensor);
      const lat = station?.lat ?? sensor.latitude;
      const lon = station?.lon ?? sensor.longitude;
      if (lat && lon) flyTo(lon, lat, 13.5, 1500);
    },
    [handleSensorClick, flyTo, closeEverything, cards, anchors],
  );
  const selectFloodPoint = useCallback(
    (point: FloodPointResponseDTO) => {
      handleFloodPointClick(point);
      cards.openPoint(point.slug);
      if (point.latitude && point.longitude) flyTo(point.longitude, point.latitude, 13.5, 1500);
    },
    [handleFloodPointClick, flyTo, cards],
  );

  // Clique no mapa vazio: abre o card de local do lado oposto ao clique (marcadores tratam o próprio clique).
  const onMapClick = useCallback((e: MapMouseEvent) => {
    if ((e.originalEvent?.target as HTMLElement | undefined)?.closest?.('.maplibregl-marker, .maplibregl-popup, [data-card-root]')) return;
    closePopups();
    const width = mapRef.current?.getContainer().clientWidth ?? 1200;
    cards.openLocation(e.lngLat.lat, e.lngLat.lng, oppositeSide(e.point.x, width));
  }, [closePopups, cards]);

  const riverSensor = useMemo(() => (cards.state.river ? sensors.find((x) => x.sensorId === cards.state.river) : undefined), [cards.state.river, sensors]);

  const sortedPoints = useMemo(() => sortPoints(floodPoints, isAdmin ? alagamentoBySlug : undefined), [floodPoints, isAdmin, alagamentoBySlug]);
  const selectedIndex = selectedFloodPoint ? sortedPoints.findIndex((p) => p.id === selectedFloodPoint.id) : -1;
  const stepPoint = (delta: number) => {
    if (sortedPoints.length === 0) return;
    selectFloodPoint(sortedPoints[(Math.max(selectedIndex, 0) + delta + sortedPoints.length) % sortedPoints.length]);
  };
  const officialWarnings = useOfficialWarnings().data?.warnings ?? [];
  const hojeCounts = useMemo(() => (isAdmin && alagamentoBySlug && !alagamentoFailed
    ? countByLevel(floodPoints.map((p) => p.slug), alagamentoBySlug) : null), [isAdmin, alagamentoBySlug, alagamentoFailed, floodPoints]);

  return (
    <div className="h-full min-h-0 w-full bg-background overflow-hidden font-sans selection:bg-primary/30 text-foreground relative">
      {/* Desktop: painel "Agora na RMR" à esquerda (360 px, a 16 px das bordas) e cartão de chuva e maré à direita (300 px). */}
      {!isMobile && (
        <>
          <LivePanel
            className="absolute bottom-4 left-4 top-4 z-20 w-[22.5rem]"
            points={floodPoints}
            sensors={sensors}
            liveStatus={liveStatus}
            lastSuccessAt={lastSuccessAt}
            overview={overview}
            selectedFloodPointId={selectedFloodPointId}
            selectedSensorId={selectedSensorId}
            onFloodPointClick={selectFloodPoint}
            onSensorClick={selectSensor}
            stations={measuredAll}
            onStationClick={selectStation}
            selectedStationId={cards.state.station}
            officialWarnings={officialWarnings}
            hoje={<PanelHoje warnings={officialWarnings} counts={hojeCounts} isAdmin={isAdmin} />}
            canSeeDataHealth={isAdmin}
            alagamentoBySlug={isAdmin ? alagamentoBySlug : undefined}
            alagamentoFailed={alagamentoFailed}
          />
          {/* Coluna direita: cartão de chuva e maré e, logo abaixo, as ferramentas do mapa (camadas, terreno e níveis de risco),
              cada uma recolhida num botão. Na mesma coluna para não se sobreporem quando o cartão cresce. */}
          <div className="pointer-events-none absolute right-4 top-4 z-30 flex w-[18.75rem] flex-col items-end gap-3">
            <RainTideCard overview={overview} className="pointer-events-auto flex w-full shrink-0 flex-col gap-2 p-3.5" />
            <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-3">
              <MapLayerPanel activeLayers={activeLayers} onToggle={toggleLayer} {...toolProps('layers')} />
              <TerrainControl enabled={showTerrain} onChange={setShowTerrain} status={terrainStatus} {...toolProps('terrain')} />
              {isAdmin && (
                <SimulacaoPanel {...toolProps('simulacao')}
                  onIniciou={() => { if (!activeLayers.includes(MEASURED_RAIN_LAYER)) toggleLayer(MEASURED_RAIN_LAYER); }} />
              )}
              {measuredOn && (
                <MeasuredRainLegendControl
                  data={measured.query.data}
                  isLoading={measured.query.isLoading}
                  isError={measured.query.isError}
                  {...toolProps('rain')}
                />
              )}
            </div>
          </div>
          {/* Legenda (5.11): um botão que abre e fecha, no canto inferior direito. */}
          <MapAlertLegend className="pointer-events-auto absolute bottom-10 right-4 z-20" />
        </>
      )}

      {/* Avisos de API: erro com horário do último dado válido, ou estado vazio explícito */}
      {(hasError || (!isLoading && sensors.length === 0 && floodPoints.length === 0)) && (
        <div className="absolute inset-x-4 top-[88px] z-30 pointer-events-auto lg:inset-x-auto lg:left-[392px] lg:right-[332px] lg:top-4">
          {hasError ? <ApiErrorBanner lastSuccessAt={lastSuccessAt} isRetrying={isRefreshing} onRetry={refetch} /> : <EmptyDataNotice />}
        </div>
      )}

      <main className="h-full w-full relative">
        <Map ref={mapRef} theme={theme} onClick={onMapClick} center={[-34.877, -8.057]} zoom={12}>
          <LocationInitializer onLocationUpdate={setUserLocation} />
          <TerrainLayer enabled={showTerrain} onStatusChange={setTerrainStatus} />
          {!isMobile && (
            <MapControls
              showLocate
              showFullscreen
              position="bottom-left"
              className="bottom-10 left-[392px]"
              onLocate={(coords) => setUserLocation({ lat: coords.latitude, lng: coords.longitude })}
              onLocateError={(msg) => notify('error', msg)}
            />
          )}

          {userLocation && (
            <MapMarker longitude={userLocation.lng} latitude={userLocation.lat}>
              <MarkerContent>
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-8 h-8 bg-chart-1 rounded-full animate-ping" />
                  <div className="relative w-4 h-4 bg-chart-1 border-2 border-border rounded-full" />
                </div>
              </MarkerContent>
            </MapMarker>
          )}

          {circleCenter && (
            <MapCircle center={circleCenter} radiusKm={3} color={circleColor} opacity={0.1} strokeColor={circleColor} strokeWidth={2} strokeOpacity={0.4} />
          )}

          <SensorMarkers
            sensors={filteredSensorsForMap}
            selectedSensorId={selectedSensorId}
            nearbySensorIds={nearbySensorIds}
            floodPoints={filteredFloodPointsForMap}
            onSelect={selectSensor}
          />
          <MeasuredRainLayer
            stations={measured.stations}
            data={measured.query.data}
            isMobile={isMobile}
            onOpen={closeEverything}
            onSelectStation={cards.openStation}
            activeId={cards.state.station}
          />
          <MapCardsLayer
            cards={cards}
            floodPoints={floodPoints}
            floodPointStatus={floodPointStatus}
            isMobile={isMobile}
            stations={anchors}
            riverSensor={riverSensor}
            onSelectPoint={selectFloodPoint}
            onCloseSelection={closeEverything}
          />
          {!isMobile && overview.tideNow && <TideMarker tide={overview.tideNow} />}
          <FloodPointMarkers
            points={filteredFloodPointsForMap}
            selectedFloodPointId={selectedFloodPointId}
            alagamentoBySlug={isAdmin ? alagamentoBySlug : undefined}
            onSelect={selectFloodPoint}
          />

          <MapSelectionPopups
            isMobile={isMobile}
            selectedSensor={selectedSensor}
            sensorStatus={sensorStatus}
            selectedFloodPoint={isMobile ? selectedFloodPoint : undefined}
            floodPointStatus={floodPointStatus}
            isFetchingStatus={isFetchingStatus}
            onShowDetails={() => setShowDetailCard(true)}
            onClose={closeEverything}
          />

        </Map>

        <MapCardsDock
          cards={cards}
          floodPoints={floodPoints}
          floodPointStatus={floodPointStatus}
          isMobile={isMobile}
          stations={anchors}
          riverSensor={riverSensor}
          onSelectPoint={selectFloodPoint}
          onCloseSelection={closeEverything}
          onReportAt={(c) => reporting.openReportAt(c)}
        />

        {showDetailCard && selectedSensor && <SensorDetailCard sensor={selectedSensor} status={sensorStatus} onClose={() => setShowDetailCard(false)} />}

        {isLoading && <MapLoadingOverlay />}

        {reporting.reportTarget && (
          <ReportFloodModal
            target={reporting.reportTarget}
            submitting={reporting.isSubmittingReport}
            error={reporting.reportError}
            onSubmit={reporting.submitReport}
            onClose={reporting.closeReport}
          />
        )}

      </main>

      {isMobile && (
        <>
          <MobileMapa
            points={floodPoints}
            alagamentoBySlug={isAdmin ? alagamentoBySlug : undefined}
            alagamentoFailed={alagamentoFailed}
            overview={overview}
            lastSuccessAt={lastSuccessAt}
            onSelect={selectFloodPoint}
            onReport={() => setWizard({})}
            hidden={selectedFloodPointId !== undefined || selectedSensorId !== undefined || Boolean(location) || Boolean(cards.state.analysis || cards.state.station || cards.state.river)}
          />
          {selectedFloodPoint && !cards.state.analysis && (
            <MobilePointSheet
              key={selectedFloodPoint.id}
              point={selectedFloodPoint}
              status={floodPointStatus}
              isFetchingStatus={isFetchingStatus}
              index={Math.max(selectedIndex, 0)}
              total={sortedPoints.length}
              onPrev={() => stepPoint(-1)}
              onNext={() => stepPoint(1)}
              onBack={closeEverything}
              onOpenAnalysis={() => cards.openAnalysis(selectedFloodPoint.slug)}
              onReport={() => setWizard({ point: selectedFloodPoint })}
            />
          )}
          {wizard && <MobileReportFlow fallbackPoint={wizard.point} points={floodPoints} send={reporting.sendReport} onClose={() => setWizard(null)} />}
        </>
      )}
      <NoticeRegion notices={notices} onDismiss={dismiss} className="max-[1023px]:bottom-auto! max-[1023px]:top-[116px]!" />
    </div>
  );
};

export default MapView;
