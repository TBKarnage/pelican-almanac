import type { FarmProfile, MapRegion } from '../types/stardew';
import { FARM_MAP_ASSETS, WORLD_MAP_ASSETS } from '../data/mapAssets';

interface AtlasArtworkProps {
  region: MapRegion;
  farmType: FarmProfile['farmType'];
  onSwitchRegion?: (region: MapRegion) => void;
}

/**
 * Renders the authentic Stardew Valley 1.6 in-game pixel-art world map
 * (dynamically matched to all 8 farm layouts for the Valley, plus the official
 * 1.6 Ginger Island map) framed in Stardew's signature wooden map border.
 */
export function AtlasArtwork({ region, farmType, onSwitchRegion }: AtlasArtworkProps) {
  const isIsland = region === 'ginger-island';
  const mapSrc = isIsland
    ? WORLD_MAP_ASSETS.gingerIsland
    : (FARM_MAP_ASSETS[farmType]?.worldMap ?? FARM_MAP_ASSETS.Standard.worldMap);

  const mapAlt = isIsland
    ? 'Official Stardew Valley 1.6 Ginger Island World Map'
    : `Official Stardew Valley 1.6 World Map (${farmType} Farm)`;

  return (
    <div className="stardew-map-canvas">
      <img
        src={mapSrc}
        alt={mapAlt}
        width={1200}
        height={720}
        draggable={false}
        className="stardew-map-img pixel-art"
      />

      {/* Authentic Stardew Valley 1.6 wooden pixel-bevel map border */}
      <div className="stardew-map-bevel" aria-hidden="true" />

      {/* Authentic in-game bottom-right region switcher inset (like Map_with_Island in 1.6) */}
      {onSwitchRegion && (
        <button
          type="button"
          className="stardew-region-inset"
          onClick={(e) => {
            e.stopPropagation();
            onSwitchRegion(isIsland ? 'valley' : 'ginger-island');
          }}
          title={isIsland ? 'Sail back to Stardew Valley' : 'Sail to Ginger Island'}
          aria-label={isIsland ? 'Switch map to Stardew Valley' : 'Switch map to Ginger Island'}
        >
          <img
            src={isIsland ? WORLD_MAP_ASSETS.valleyInset : WORLD_MAP_ASSETS.islandInset}
            alt=""
            draggable={false}
            className="pixel-art"
          />
          <span className="stardew-region-inset-label">
            {isIsland ? 'Valley' : 'Island'}
          </span>
        </button>
      )}
    </div>
  );
}
