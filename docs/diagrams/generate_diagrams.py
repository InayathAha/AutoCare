import urllib.request
import json
import os

def render_diagram(mermaid_file, output_png):
    with open(mermaid_file, "r", encoding="utf-8") as f:
        source = f.read()

    payload = json.dumps({
        "diagram_source": source,
        "diagram_type": "mermaid",
        "output_format": "png"
    }).encode("utf-8")

    req = urllib.request.Request(
        "https://kroki.io",
        data=payload,
        headers={
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0"
        }
    )

    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            img_data = res.read()
            with open(output_png, "wb") as out:
                out.write(img_data)
            print(f"Successfully generated {output_png} ({len(img_data)} bytes)")
            return True
    except Exception as e:
        print(f"Failed to generate {output_png}: {e}")
        if hasattr(e, "read"):
            print(e.read().decode("utf-8", errors="ignore"))
        return False

if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.abspath(__file__))
    uml_src = os.path.join(base_dir, "uml-class-diagram.mermaid")
    uml_out = os.path.join(base_dir, "uml-class-diagram.png")
    erd_src = os.path.join(base_dir, "erd.mermaid")
    erd_out = os.path.join(base_dir, "eer-diagram.png")
    erd_copy = os.path.join(base_dir, "erd.png")

    print("Rendering UML diagram...")
    render_diagram(uml_src, uml_out)

    print("Rendering EER / ERD diagram...")
    if render_diagram(erd_src, erd_out):
        # Also copy as erd.png for convenience
        with open(erd_out, "rb") as src, open(erd_copy, "wb") as dst:
            dst.write(src.read())
        print(f"Copied to {erd_copy}")
