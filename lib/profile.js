// The Winnipeg channel: which stations to show on each page, plus the time zone, news feed and climate station.
// Station codes are Environment Canada citypage site codes.
module.exports = {
  home: { code: 's0000193', label: 'WINNIPEG', prov: 'MB' },
  tz: 'America/Winnipeg',
  newsUrl: 'https://www.cbc.ca/webfeed/rss/rss-canada-manitoba',
  climateStation: '5023227', // Winnipeg Richardson Int'l, for yesterday's high/low
  precipTitle: 'MANITOBA PRECIPITATION FORECAST',
  pages: [
    [['BRANDON', 's0000492'], ['THE PAS', 's0000644'], ['FLIN FLON', 's0000015'], ['THOMPSON', 's0000695'], ['CHURCHILL', 's0000779'], ['KENORA', 's0000651'], ['THUNDER BAY', 's0000411']],
    [['VICTORIA', 's0000775'], ['VANCOUVER', 's0000141'], ['EDMONTON', 's0000045'], ['CALGARY', 's0000047'], ['SASKATOON', 's0000797'], ['REGINA', 's0000788'], ['WHITEHORSE', 's0000825']],
    [['TORONTO', 's0000458'], ['OTTAWA', 's0000430'], ['QUEBEC CITY', 's0000620'], ['MONTREAL', 's0000635'], ['FREDERICTON', 's0000250'], ['HALIFAX', 's0000318'], ["ST.JOHN'S", 's0000280']],
  ],
  precip: [['BRANDON', 's0000492'], ['THE PAS', 's0000644'], ['FLIN FLON', 's0000015'], ['THOMPSON', 's0000695'], ['CHURCHILL', 's0000779']],
};

// Province directory each station's forecast file is published under
module.exports.provinces = {
  s0000193: 'MB', s0000492: 'MB', s0000644: 'MB', s0000015: 'MB', s0000695: 'MB', s0000779: 'MB',
  s0000651: 'ON', s0000411: 'ON', s0000458: 'ON', s0000430: 'ON',
  s0000775: 'BC', s0000141: 'BC', s0000045: 'AB', s0000047: 'AB', s0000797: 'SK', s0000788: 'SK', s0000825: 'YT',
  s0000620: 'QC', s0000635: 'QC', s0000250: 'NB', s0000318: 'NS', s0000280: 'NL',
};
