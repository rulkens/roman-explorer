import package::lib::fullscreen::fullscreenClip;
import package::output::io::FullscreenOut;

@vertex fn vs(@builtin(vertex_index) vertexIndex: u32) -> FullscreenOut {
    return FullscreenOut(fullscreenClip(vertexIndex));
}
