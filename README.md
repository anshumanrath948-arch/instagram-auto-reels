# Instagram Auto Reels — starter

This repository creates a simple vertical MP4 reel from a product image. It is a **reel-generation starter**, not an Instagram auto-publisher.

## Run it on GitHub (free tier)

1. Open the **Actions** tab in this repository.
2. Select **Build product reel**.
3. Click **Run workflow**.
4. Enter a publicly accessible product-image URL and a short headline.
5. When the run finishes, download the `instagram-reel` artifact.

You can use this Shopify product image as a test:

`https://cdn.shopify.com/s/files/1/1035/7266/8780/files/Front_1_c_1.jpg?v=1796467653`

## Run locally

Requires Python 3.11+ and FFmpeg installed.

```bash
pip install -r requirements.txt
python reel_maker.py --image-url "https://example.com/product.jpg" --headline "NEW DROP" --output reel.mp4
```

## Important

- The workflow only generates an MP4; it does not publish to Instagram.
- Automatic Instagram publishing requires an eligible Instagram professional account, Meta app/API setup, permissions, and securely stored credentials. Never commit access tokens or passwords to this public repository.
- Keep product images and music rights-cleared. This starter uses no music.
