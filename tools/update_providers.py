#!/usr/bin/env python3
"""Refreshes where each Top 250 movie can be watched in the US (site/movies/providers.js).

Data: TMDB's watch-provider feed, which comes from JustWatch and must be credited to them on the page. It has
services but no prices; the hand-checked prices live in site/movies/watch.js and are never touched here.
Run by .github/workflows/movie-providers.yml, which supplies TMDB_API_KEY. Self-check: python3 tools/update_providers.py --test"""
import collections, datetime, json, os, pathlib, re, sys, time, urllib.error, urllib.request

HERE = pathlib.Path(__file__).resolve().parent.parent / 'site/movies'
OUT = HERE / 'providers.js'
LIBRARY = {'Kanopy', 'Hoopla'}
LIVE_TV = {'fuboTV', 'YouTube TV', 'Philo', 'FXNow', 'TNT', 'TBS', 'tru TV', 'TCM'}  # need a live TV or cable plan
RENAME = {'Amazon Video': 'Amazon', 'Amazon Prime Video': 'Prime Video', 'Apple TV Store': 'Apple TV', 'Fandango At Home': 'Fandango at Home',
          'Fandango at Home Free': 'Fandango at Home', 'Disney Plus': 'Disney+', 'Tubi TV': 'Tubi', 'YouTube Free': 'YouTube',
          'Amazon Prime Video Free': 'Prime Video', 'JustWatch TV Store': 'JustWatch', 'JustWatch TV Free': 'JustWatch', 'Google Play Movies': 'Google Play',
          'Broadway HD': 'BroadwayHD', 'Britbox': 'BritBox', 'Great American Pure Flix': 'Pure Flix', 'VIX': 'ViX', 'Max': 'HBO Max', 'Spectrum On Demand': 'Spectrum', 'hoopla': 'Hoopla'}


def tidy(name):
    """One name per service: plan tiers and add-on channels of the same service collapse together."""
    n = re.sub(r'\s+', ' ', name).strip()
    n = re.sub(r' (Amazon|Amzon|Apple TV|Roku Premium) Channels?$', '', n, flags=re.I)
    n = re.sub(r' (Standard |Basic )?with Ads$', '', n)
    n = re.sub(r'^(Paramount|MGM|AMC) Plus\b', r'\1+', n)
    n = re.sub(r'^(Paramount\+|Peacock|ViX) (Essential|Premium)( Plus)?$', r'\1', n)
    return RENAME.get(n, n)


def sort_offers(us):
    names = lambda *kinds: list(dict.fromkeys(tidy(p['provider_name']) for k in kinds for p in sorted(us.get(k, []), key=lambda p: p.get('display_priority', 999))))
    sub, free = names('flatrate'), names('free', 'ads')
    return {'sub': [n for n in sub if n not in LIBRARY | LIVE_TV], 'tv': [n for n in sub if n in LIVE_TV], 'free': [n for n in free if n not in LIBRARY and n not in sub],
            'lib': sorted(LIBRARY & {*sub, *free}, reverse=True), 'rent': names('rent'), 'buy': names('buy')}


def get(imdb, key):
    # the short key goes in the address, the long read token in a header; TMDB accepts either
    long = len(key) > 40
    url = f'https://api.themoviedb.org/3/movie/tt{imdb}?append_to_response=watch/providers' + ('' if long else f'&api_key={key}')
    req = urllib.request.Request(url, headers={'Authorization': f'Bearer {key}'} if long else {})
    for wait in (2, 10, None):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code == 401:
                sys.exit('TMDB refused the key. Check the TMDB_API_KEY secret.')
            if wait is None:
                raise
        except OSError:
            if wait is None:
                raise
        time.sleep(wait)


def main():
    key = os.environ.get('TMDB_API_KEY', '').strip() or sys.exit('TMDB_API_KEY is missing.')
    movies = re.findall(r'(?:^|`)(\d{7,8})\|([^|]+)\|', (HERE / 'movies.js').read_text('utf8'), re.M)
    assert len(movies) == 250, f'{len(movies)} movies read from movies.js, expected 250'
    films, missing, raw = {}, [], collections.Counter()
    for imdb, title in movies:
        d = get(imdb, key)
        if not d or d.get('imdb_id') != f'tt{imdb}':
            missing.append(title)
            continue
        us = d['watch/providers']['results'].get('US', {})
        raw.update((k, p['provider_name']) for k, v in us.items() if isinstance(v, list) for p in v)
        films[imdb] = sort_offers(us)
    print(len(films), 'of', len(movies), 'found. Missing:', missing)
    print('Names seen:', sorted(raw.items(), key=lambda x: -x[1]))
    if len(films) < len(movies) * .9:
        sys.exit('Too many movies missing, so the old list stays in place.')
    rows = ',\n'.join(f'"{i}":' + json.dumps(f, ensure_ascii=False, separators=(',', ':')) for i, f in films.items())
    OUT.write_text(f'// Written every week by tools/update_providers.py. Do not edit: changes are overwritten. Source: JustWatch via TMDB.\n'
                   f'const PROVIDERS={{date:"{datetime.date.today()}",films:{{\n{rows}\n}}}};\n', 'utf8')


def test():
    p = lambda *a: [{'provider_name': n, 'display_priority': i} for i, n in enumerate(a)]
    got = sort_offers({'flatrate': p('Netflix', 'Netflix Standard with Ads', 'HBO Max Amazon Channel', 'MGM Plus Roku Premium Channel', 'MGM+ Amazon Channel', 'Paramount Plus Premium', 'Paramount Plus Essential', 'Starz Apple TV channel', 'fuboTV', 'Kanopy'), 'ads': p('Tubi TV'), 'free': p('Tubi TV', 'hoopla'),
                       'rent': p('Amazon Video', 'Apple TV Store')})
    assert got == {'sub': ['Netflix', 'HBO Max', 'MGM+', 'Paramount+', 'Starz'], 'tv': ['fuboTV'], 'free': ['Tubi'], 'lib': ['Kanopy', 'Hoopla'], 'rent': ['Amazon', 'Apple TV'], 'buy': []}, got
    print('OK')


test() if '--test' in sys.argv else main()
