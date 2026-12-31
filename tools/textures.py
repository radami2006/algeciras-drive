"""Pack original CC0 Poly Haven textures for offline file:// use."""
from paths import DATA, RAW, ROOT, read_module
import requests,base64,json,hashlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
names=['asphalt_02','rectangular_paving','kloofendal_48d_partly_cloudy_puresky']
def fetch(name):
    name, _, size = name.partition('@')
    title, _, channel = name.partition(':')
    files=requests.get('https://api.polyhaven.com/files/'+title,
                       headers={'User-Agent':'Algeciras Drive personal asset packer'},timeout=25).json()
    item=files['hdri']['2k']['hdr'] if 'hdri' in files else files[channel or 'Diffuse']['1k']['jpg']
    data=requests.get(item['url'],timeout=90).content
    print(name,len(data),data[:72],flush=True)
    assert hashlib.md5(data).hexdigest()==item['md5']
    if size: data = shrink(data, int(size))
    return base64.b64encode(data).decode()
# The game paints these on small squares: they travel at that size, with no loss.
def shrink(data, size):
    from PIL import Image
    import io
    out = io.BytesIO()
    Image.open(io.BytesIO(data)).convert('RGB').resize((size, size), Image.BILINEAR, reducing_gap=2).save(out, 'WEBP', lossless=True)
    return out.getvalue()
def pack(file, variable, sources):
    with ThreadPoolExecutor(3) as pool:
        assets = list(pool.map(fetch, sources))
    (DATA/file).write_text('// Poly Haven CC0. Sources in textures.py\nexport const ' +
                          variable + '=' + json.dumps(assets) + ';\n')

def pack_leaves():
    pack('leaves.js', 'leafAssets', [tree + ':leaves_' + channel
        for tree in ['island_tree_01','jacaranda_tree'] for channel in ['diff', 'alpha']])

if __name__ == '__main__':
    pack_leaves()
    pack('surfaces.js', 'photoAssets', names)
    pack('masonry.js', 'wallAssets', ['white_stucco@256', 'red_bricks_04@256'])
    pack('flora.js', 'plantAssets', ['palm_tree_bark@512', 'bark_brown_02@512', 'grass_ground'])
