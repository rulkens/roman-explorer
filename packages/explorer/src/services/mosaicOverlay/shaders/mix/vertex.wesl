import package::lib::fullscreen::fullscreenClip;
import package::mix::io::FullscreenOut;

@vertex fn vs(@builtin(vertex_index) vertexIndex: u32) -> FullscreenOut {
    return FullscreenOut(fullscreenClip(vertexIndex));
}
