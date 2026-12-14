// The chunk mesh onto the sky: one vertex per mesh point, its offset from the layer's anchor in view space.
import package::accumulate::io::{Layer, VOut};
import package::lib::projection::{View, skyToClip};

@group(0) @binding(0) var<uniform> view: View;
@group(1) @binding(0) var<uniform> layer: Layer;

@vertex fn vs(@location(0) offset: vec3f, @location(1) uv: vec2f) -> VOut {
    return VOut(skyToClip(view, layer.anchor, offset), uv);
}
