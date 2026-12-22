import { Images, type Layer, type TypeIconOptions } from '@eveshipfit/images';

/**
 * Type icons come from images.evetech.net. Everything CCP does not serve there
 * (UI textures, attribute, effect and market group icons) keeps coming from the
 * bundled client images.
 */
export class EveImages extends Images {
  override typeIcon(typeId: number, _options?: TypeIconOptions): Layer[] {
    return [{ src: `https://images.evetech.net/types/${typeId}/icon?size=64` }];
  }
}
