import package::blur::io::FullscreenOut;
import package::lib::fullscreen::fullscreenClip;

@vertex fn vs(@builtin(vertex_index) vertexIndex: u32) -> FullscreenOut {
    return FullscreenOut(fullscreenClip(vertexIndex));
}
