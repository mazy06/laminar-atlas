"""Audit the blind rankings, then compute exact random-review benchmarks."""
import csv
import io
from math import comb, isclose
from statistics import mean
from figure import ROOT


def read(name):
    with (ROOT/'results'/(name+'.csv')).open(encoding='utf-8') as f:
        return list(csv.DictReader(f))


def band(rows,matched):
    """Convolve the patient-specific without-replacement counts."""
    prob=[1.]
    for r in rows:
        n=int(r['measurable']) if matched else 272
        k=int(r['selected_measurable'] if matched else r['budget'])
        m=int(r['all_gains'])
        out=[0.]*(len(prob)+k)
        for i in range(k+1):
            p=comb(m,i)*comb(n-m,k-i)/comb(n,k)
            for j,v in enumerate(prob):
                out[i+j]+=p*v
        prob=out
    assert isclose(sum(prob),1)
    def quantile(q):
        total=0
        for i,p in enumerate(prob):
            total+=p
            if total>=q:
                return i
    return (round(sum(i*p for i,p in enumerate(prob)),9),quantile(.025),quantile(.975))


def summary():
    grid,tests=read('blind-grid'),read('blind-tests')
    raw=read('verona-regions')
    spatial=read('regions')
    alt=read('verona-profile-regions')
    assert len(grid)==5*272==len({(r['patient'],r['region']) for r in grid})
    assert len(tests)==198
    assert len(set((r['patient'],r['rule'],r['test'],r['budget']) for r in tests))==len(tests)
    values={}
    for design,table,column in [('patient',raw,'other_patients_delta_auc'),('slide',raw,'other_slide_delta_auc'),
                                ('profile',alt,'profile_other_patients_gain'),('spatial',spatial,'delta_auc')]:
        values[design]={(r.get('patient',r.get('section')),r['region']):float(r[column]) for r in table}
    for t in grid:
        for d,lookup in values.items():
            raw_value=t[d+'_delta']
            key=(t['patient'],t['region'])
            if key in lookup:
                assert isclose(float(raw_value),lookup[key],abs_tol=1e-12)
            else:
                assert raw_value==''
    groups={}
    for r in tests:
        p,d,k,rule=r['patient'],r['test'],int(r['budget']),r['rule']
        tiles=[t for t in grid if t['patient']==p]
        key=('slide_' if d=='slide' and rule in ('counts','rgb') else '')+rule+'_rank'
        assert sorted(int(t[key]) for t in tiles)==list(range(1,273))
        if rule in ('density','spread'):
            col='cells' if rule=='density' else 'rgb_spread'
            order=sorted(tiles,key=lambda v:-float(v[col]))
            assert all(int(v[key])==i+1 for i,v in enumerate(order))
        eligible=[t for t in tiles if t[d+'_delta']!='']
        good=[v for v in eligible if float(v[d+'_delta'])>0]
        bad=[v for v in eligible if float(v[d+'_delta'])<=0]
        assert len(eligible)==int(r['measurable']) and len(good)==int(r['all_gains'])
        selected=[t for t in eligible if int(t[key])<=k]
        assert len(selected)==int(r['selected_measurable'])==k-int(r['unscorable'])
        result=[float(v[d+'_delta']) for v in selected]
        assert [sum(v>0 for v in result),sum(v==0 for v in result),sum(v<0 for v in result)]==[int(r[c]) for c in ('gains','ties','losses')]
        def score(t):
            if rule=='density':
                return int(t['cells'])
            if rule=='spread':
                return float(t['rgb_spread'])
            return -int(t[key])
        # Scores tied among the learned forecasts can only occur on empty, unscored tiles here.
        hits=sum((score(a)>score(b))+.5*(score(a)==score(b)) for a in good for b in bad)
        assert len(good)*len(bad)==int(r['comparable_pairs'])
        assert isclose(hits/len(good)/len(bad),float(r['rank_auc']),abs_tol=1e-12)
        tag='10x' if p=='10x' else d
        groups.setdefault((tag,rule,k),[]).append(r)
    out=io.StringIO()
    w=csv.writer(out,lineterminator='\n')
    fields=['measurable','all_gains','selected_measurable','gains','losses','ties','unscorable']
    w.writerow(['design','rule','budget','reviewed',*fields,'random_mean','random_low','random_high',
                'matched_mean','matched_low','matched_high','macro_auc','pair_weighted_auc','macro_without_VR23'])
    for (d,rule,k),rows in groups.items():
        assert len(rows)==(1 if d=='10x' else 4)
        counts=[sum(int(r[field]) for r in rows) for field in fields]
        macro=mean(float(r['rank_auc']) for r in rows)
        weighted=sum(int(r['comparable_pairs'])*float(r['rank_auc']) for r in rows)/sum(int(r['comparable_pairs']) for r in rows)
        trimmed=mean(float(r['rank_auc']) for r in rows if r['patient']!='VR23') if d!='10x' else ''
        w.writerow([d,rule,k,k*len(rows),*counts,*band(rows,False),*band(rows,True),round(macro,9),
                    round(weighted,9),round(trimmed,9) if trimmed!='' else ''])
    return out.getvalue()


if __name__=='__main__':
    text=summary()
    (ROOT/'results/blind-yield.csv').write_text(text,encoding='utf-8')
    print('All ranks, recorded outcomes and review totals checked.')
