from PIL import Image, ImageChops

def fix_ios_icon(input_path, output_path, size=1024, zoom=0.10):
    img = Image.open(input_path).convert("RGB")
    # 1. Crop out the outer white border
    bg = Image.new("RGB", img.size, (255, 255, 255))
    diff = ImageChops.difference(img, bg).convert("L").point(lambda x: 255 if x > 15 else 0)
    bbox = diff.getbbox()
    if bbox:
        img = img.crop(bbox)

    # 2. Zoom in (trim rounded corners off all 4 sides so zero black remains)
    w, h = img.size
    mx = int(w * zoom)
    my = int(h * zoom)
    img = img.crop((mx, my, w - mx, h - my))

    # 3. Scale edge-to-edge to 1024x1024
    img = img.resize((size, size), Image.Resampling.LANCZOS)
    img.save(output_path, "PNG")
    print(f"Saved full-bleed square icon to {output_path}")

fix_ios_icon(
    "assets/icon.png",
    "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png",
    zoom=0.19
)
