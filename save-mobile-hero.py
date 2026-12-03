from PIL import Image
image=Image.open('C:/Users/inzra/.codex/generated_images/01a23b42-bb6f-7c52-b478-df4bb5677dfc/exec-fae94f72-e935-449b-887f-4d78c1cfb5fc.png')
image.resize((810,1080)).save('public/assets/img/hero-mobile.webp','WEBP',quality=86)
