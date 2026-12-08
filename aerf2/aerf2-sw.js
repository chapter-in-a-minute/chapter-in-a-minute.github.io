'use strict';
const BUILD = 'aerf2-203';
const SHELL = 'aerf2-shell-' + BUILD;
const DATA = 'aerf2-data-' + BUILD;
const IMGS = 'aerf2-img';
const LITE_SERMONS = location.origin + '/aerf2/data/sermons-lite.json';
const SERMONS_REQ = '/katamares/data/sermons.json';
const MAXCACHE = 6000000;
const MAXENTRIES = 400;
const NETWAIT = 2000;
const PRECACHE_WAIT = 8000;
const CORE = [
  '/aerf2/',
  '/aerf2/index.html',
  '/aerf2/app.webmanifest',
  '/aerf2/daily/',
  '/aerf2/occasions/',
  '/aerf2/bible/',
  '/aerf2/characters/men/',
  '/aerf2/characters/women/',
  '/entry.css',
  '/aerf2/appbar.css',
  '/aerf2/appbar.js',
  '/katamares/appbar.css',
  '/katamares/appbar.js',
  '/occasions/appbar.css',
  '/occasions/appbar.js',
  '/chapter/appbar.css',
  '/chapter/appbar.js',
  '/bible-characters/appbar.css',
  '/bible-characters/appbar.js',
  '/katamares/style.css',
  '/katamares/app.js',
  '/katamares/coptic.js',
  '/katamares/seasons.js',
  '/occasions/style.css',
  '/occasions/app.js',
  '/chapter/',
  '/chapter/index.html',
  '/chapter/style.css',
  '/chapter/app.js',
  '/chapter/books-index.json',
  '/chapter/books.json',
  '/bible-characters/style.css',
  '/bible-characters/app.js',
  '/bible-characters/men/',
  '/bible-characters/women/',
  '/aerf2/icons/aerf2-icon-192-v2.png',
  '/aerf2/icons/aerf2-icon-180-v2.png',
  '/icons/t-men.webp',
  '/icons/t-women.webp',
  '/icons/t-occasions.webp',
  '/icons/t-chapter.webp',
  '/icons/t-taamolat.webp',
  '/icons/1-t-kapsula.webp',
  '/aerf2/icons/t-occasions-aerf2.webp',
  '/aerf2/icons/t-studies-aerf.webp',
  '/fonts/plex400.woff2',
  '/fonts/plex700.woff2'];

const BULK = [
  '/bible-characters/data/k/men/p233aa1fc151b/c001.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c002.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c277.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c003.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c167.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c278.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c004.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c279.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c280.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c005.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c281.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c006.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c007.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c202.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c008.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c009.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c178.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c179.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c180.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c010.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c011.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c012.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c013.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c014.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c185.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c197.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c015.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c198.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c181.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c016.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c017.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c236.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c018.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c019.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c020.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c021.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c022.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c023.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c026.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c027.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c216.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c260.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c209.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c257.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c253.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c243.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c287.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c024.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c025.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c213.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c028.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c031.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c222.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c045.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c223.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c224.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c046.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c049.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c262.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c261.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c247.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c263.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c169.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c226.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c256.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c266.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c225.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c060.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c221.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c271.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c274.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c242.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c212.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c275.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c241.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c251.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c079.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c218.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c080.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c081.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c029.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c030.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c031.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c032.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c282.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c283.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c033.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c034.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c035.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c036.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c037.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c038.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c039.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c040.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c041.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c042.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c043.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c044.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c047.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c048.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c050.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c051.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c234.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c285.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c286.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c235.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c052.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c053.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c054.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c055.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c056.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c057.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c058.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c284.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c059.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c061.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c062.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c063.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c064.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c065.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c227.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c228.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c183.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c196.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c184.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c203.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c066.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c067.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c068.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c069.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c070.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c071.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c072.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c073.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c074.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c075.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c076.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c077.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c078.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c206.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c233.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c090.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c093.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c094.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c098.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c099.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c100.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c170.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c171.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c201.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c200.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c199.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c172.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c173.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c174.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c175.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c176.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c177.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c101.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c168.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c102.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c103.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c190.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c191.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c186.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c104.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c105.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c106.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c195.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c107.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c207.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c108.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c187.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c230.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c188.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c193.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c194.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c109.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c205.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c204.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c232.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c111.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c112.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c113.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c114.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c115.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c116.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c117.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c118.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c288.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c291.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c292.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c297.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c120.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c121.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c122.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c123.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c124.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c125.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c126.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c128.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c129.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c130.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c131.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c189.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c229.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c132.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c133.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c134.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c135.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c136.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c137.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c139.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c140.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c141.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c142.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c143.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c231.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c182.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c192.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c144.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c145.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c147.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c148.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c149.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c150.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c151.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c152.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c153.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c154.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c155.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c156.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c293.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c294.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c295.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c296.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c298.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c299.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c300.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c301.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c302.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c303.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c304.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c305.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c306.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c307.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c308.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c309.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c310.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c311.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c312.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c314.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c315.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c316.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c317.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c318.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c319.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c320.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c321.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c322.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c323.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c324.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c341.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c342.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c343.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c344.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c345.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c346.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c347.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c348.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c349.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c350.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c351.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c352.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c353.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c354.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c355.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c356.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c357.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c358.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c359.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c360.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c361.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c362.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c363.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c364.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c365.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c366.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c367.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c368.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c369.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c370.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c371.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c372.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c373.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c374.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c375.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c376.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c377.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c378.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c379.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c380.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c381.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c382.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c383.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c384.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c385.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c386.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c387.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c388.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c389.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c390.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c391.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c392.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c393.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c394.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c395.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c396.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c397.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c398.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c399.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c400.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c401.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c402.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c403.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c404.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c405.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c406.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c407.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c408.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c409.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c410.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c411.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c412.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c413.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c414.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c415.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c416.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c417.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c418.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c419.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c420.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c421.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c422.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c423.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c424.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c425.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c426.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c427.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c428.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c429.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c430.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c431.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c432.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c433.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c434.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c435.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c436.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c437.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c438.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c439.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c440.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c441.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c442.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c443.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c444.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c445.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c325.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c326.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c327.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c328.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c329.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c330.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c331.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c332.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c333.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c334.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c335.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c336.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c337.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c338.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c339.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c340.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c157.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c158.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c159.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c160.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c161.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c162.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c163.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c164.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c165.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c166.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c082.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c244.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c083.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c084.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c085.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c086.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c246.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c254.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c255.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c087.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c264.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c265.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c249.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c250.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c088.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c089.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c252.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c091.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c237.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c092.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c095.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c096.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c220.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c208.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c097.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c219.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c238.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c211.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c258.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c276.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c259.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c214.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c110.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c289.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c290.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c119.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c120.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c123.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c127.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c128.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c210.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c240.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c135.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c138.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c217.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c239.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c146.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c267.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c268.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c269.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c270.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c272.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c273.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c313.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c215.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c248.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c245.json',
  '/aerf2/icons/aerf2-icon-512-v2.png',
  '/aerf2/icons/aerf2-icon-64-v2.png',
  '/katamares/data/days.json',
  '/katamares/data/med.json',
  '/occasions/data/occ-lite.json',
  '/occasions/data/occ-body-afrah.json',
  '/occasions/data/occ-body-eyad.json',
  '/occasions/data/occ-body-ganayez.json',
  '/occasions/data/occ-body-khidma.json',
  '/occasions/data/occ-body-other.json',
  '/occasions/data/occ-body-shabab.json',
  '/chapter/manifest.webmanifest',
  '/bible-characters/data/men-lite.json',
  '/bible-characters/data/women-lite.json',
  '/bible-characters/data/portraits.json',
  '/bible-characters/data/charbooks.json',
  '/aerf2/data/sermons-lite.json',
  '/katamares/fonts/amiri400.woff2',
  '/katamares/fonts/amiri700.woff2',
  '/katamares/fonts/kufi.woff',
  '/katamares/fonts/naskh.woff',
  '/katamares/fonts/ruqaa400.woff2',
  '/katamares/fonts/ruqaa700.woff2',
  '/occasions/fonts/arefruqaa-arabic-700.woff2',
  '/occasions/fonts/cairo-arabic-700.woff2',
  '/occasions/fonts/elmessiri.woff2',
  '/chapter/fonts/arefruqaa-arabic-700.woff2',
  '/chapter/fonts/arefruqaa-latin-700.woff2',
  '/chapter/fonts/cairo-arabic-700.woff2',
  '/chapter/fonts/cairo-latin-700.woff2',
  '/chapter/fonts/noto-greek-700.woff2',
  '/chapter/fonts/noto-hebrew-700.woff2',
  '/chapter/fonts/naskh.woff2',
  '/bible-characters/fonts/markazi.woff2',
  '/chapter/icons/favicon-48.png',
  '/chapter/icons/apple-touch-icon.png',
  '/chapter/icons/icon-192.png',
  '/chapter/icons/icon-maskable-192.png',
  '/chapter/icons/hero.jpg'];



function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

/* أي حاجة متخزنة في DATA أو SHELL — SHELL تبقى احتياطي حقيقي */
async function fromCaches(req) {
  for (const name of [DATA, SHELL]) {
    const c = await caches.open(name);
    const hit = (await c.match(req)) || (await c.match(req, { ignoreSearch: true }));
    if (hit) return hit;
  }
  return null;
}
async function trim(c) {
  try {
    const keys = await c.keys();
    if (keys.length > MAXENTRIES) for (const k of keys.slice(0, keys.length - MAXENTRIES + 40)) await c.delete(k);
  } catch (e) { }
}
/* جلب من الشبكة مع تحديث الكاش — بترجع null لو الشبكة وقعت */
async function fromNet(req) {
  try {
    const r = await fetch(req);
    if (r && r.ok) {
      const len = +(r.headers.get('content-length') || 0);
      if (!len || len < MAXCACHE) {
        try { const c = await caches.open(DATA); await c.put(req, r.clone()); await trim(c); } catch (err) { }
      }
    }
    return r;
  } catch (err) { return null; }
}
async function precache(list, waitMs) {
  const c = await caches.open(SHELL);
  await Promise.all(list.map(u => Promise.race([
    c.add(new Request(u, { cache: 'reload' })).catch(() => { }),
    delay(waitMs)
  ])));
}

async function fillOne(c, u) {
  try { const hit = await c.match(u, { ignoreSearch: true }); if (hit) return; } catch (e) { }
  try { const r = await fetch(new Request(u, { cache: 'reload' })); if (r && r.ok) await c.put(u, r.clone()); } catch (e) { }
}
/* تعبئة تدريجية بعد التفعيل: ما لا يتّسع له التثبيت يُجلب في الخلفية */
async function fillAll(list, conc) {
  const c = await caches.open(SHELL);
  let i = 0;
  const worker = async () => { while (i < list.length) { const u = list[i++]; await fillOne(c, u); } };
  await Promise.all(Array.from({ length: conc }, worker));
}
self.addEventListener('install', e => {
  e.waitUntil((async () => { try { await precache(CORE, PRECACHE_WAIT); } catch (err) { } await self.skipWaiting(); })());
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if ((k.startsWith('aerf2-shell-') || k.startsWith('aerf2-data-')) && k !== SHELL && k !== DATA) await caches.delete(k);
    await self.clients.claim();
    await fillAll(BULK, 6);
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) {
    if (req.destination === 'image') {
      e.respondWith((async () => {
        const c = await caches.open(IMGS);
        const hit = await c.match(req);
        if (hit) return hit;
        try { const r = await fetch(req); if (r) { try { await c.put(req, r.clone()); } catch (err) { } } return r; }
        catch (err) { return Response.error(); }
      })());
    }
    return;
  }
  if (url.pathname.indexOf('/chapter/data/') === 0) return;
  /* المانيفست لازم ييجي من الشبكة الأول: عليه بيتوقف وصول تحديث الأيقونة والاسم */
  if (url.pathname === '/aerf2/app.webmanifest') {
    e.respondWith((async () => {
      try {
        const r = await fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
        if (r && r.ok) {
          try { const c = await caches.open(SHELL); await c.put(url.origin + url.pathname, r.clone()); } catch (err) { }
          return r;
        }
        return (await fromCaches(req)) || r;
      } catch (err) {
        return (await fromCaches(req)) || Response.error();
      }
    })());
    return;
  }
  if (url.pathname === SERMONS_REQ) {
    /* نسخة اعرف المخففة: ٣ عظات لكل يوم بدل الملف الكامل */
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const hit = await c.match(LITE_SERMONS);
      if (hit) return hit;
      return (await fromNet(req)) || Response.error();
    })());
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const key = url.origin + url.pathname;
      try {
        const r = await fetch(req, { cache: 'reload' });
        if (r && r.ok) { try { await c.put(key, r.clone()); } catch (err) { } return r; }
        return (await fromCaches(req)) || r;
      } catch (err) {
        return (await fromCaches(req)) || (await c.match(key, { ignoreSearch: true })) || (await c.match(location.origin + '/aerf2/index.html')) || (await c.match(location.origin + '/aerf2/')) || Response.error();
      }
    })());
    return;
  }
  if (req.destination === 'font' || req.destination === 'image') {
    e.respondWith((async () => {
      const hit = await fromCaches(req);
      if (hit) { fromNet(req); return hit; }
      return (await fromNet(req)) || Response.error();
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await fromCaches(req);
    if (hit) {
      const net = fromNet(req);
      const fresh = await Promise.race([net, delay(NETWAIT)]);
      return (fresh && fresh.ok) ? fresh : hit;
    }
    return (await fromNet(req)) || Response.error();
  })());
});
