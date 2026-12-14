"""Generate modern application icon for Voice Cloning Studio."""
from PIL import Image, ImageDraw

def create_app_icon():
    size = 256
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Rounded rectangle background with vibrant gradient / deep purple tone
    draw.rounded_rectangle(
        [(12, 12), (size - 12, size - 12)],
        radius=48,
        fill=(30, 27, 75, 255),  # Indigo 950
        outline=(99, 102, 241, 255),  # Indigo 500
        width=6
    )

    # Stylized sound waves / studio condenser microphone
    # Draw mic capsule
    draw.rounded_rectangle(
        [(100, 50), (156, 130)],
        radius=28,
        fill=(99, 102, 241, 255),  # Indigo 500
        outline=(165, 180, 252, 255),
        width=4
    )
    # Mic arc
    draw.arc(
        [(80, 80), (176, 155)],
        start=0,
        end=180,
        fill=(165, 180, 252, 255),
        width=6
    )
    # Mic stand line & base
    draw.line([(128, 155), (128, 188)], fill=(165, 180, 252, 255), width=6)
    draw.line([(96, 188), (160, 188)], fill=(165, 180, 252, 255), width=6)

    # Audio sound waves on sides
    waves = [
        # left wave 1
        [(58, 90), (58, 120)],
        # left wave 2
        [(40, 98), (40, 112)],
        # right wave 1
        [(198, 90), (198, 120)],
        # right wave 2
        [(216, 98), (216, 112)],
    ]
    for w in waves:
        draw.line(w, fill=(245, 158, 11, 255), width=6)  # Amber 500

    # Save PNG
    img.save("app_icon.png", format="PNG")

    # Save multi-size ICO
    icon_sizes = [(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    img.save("app_icon.ico", format="ICO", sizes=icon_sizes)
    print("Icon generated: app_icon.ico and app_icon.png")

if __name__ == "__main__":
    create_app_icon()
