"""Run unchanged test bodies against npm dist, substituting only import paths.
Expected for the audited 1.5.1 tarball: 44 pass, 17 fail. Nonzero exit is retained.
"""
import os,pathlib,shutil,subprocess,tempfile
root=pathlib.Path(__file__).resolve().parent
source=pathlib.Path(os.environ.get('CPSAT_COMPETITOR','/tmp/cpsat-js-investigation'))
published=pathlib.Path('/tmp/cpsat-js-published')
dest=pathlib.Path(tempfile.mkdtemp(prefix='cpsat-published-tests-'))
shutil.copytree(source/'test',dest/'test')
for name in ['vitest.config.ts','package.json']:shutil.copyfile(source/name,dest/name)
(dest/'node_modules').symlink_to(source/'node_modules',target_is_directory=True)
for p in (dest/'test').rglob('*.ts'):
    p.write_text(p.read_text().replace('../../src/',str(published/'dist')+'/'))
with (root/'evidence/published-package-tests.log').open('w') as log:
    result=subprocess.run([str(source/'node_modules/.bin/vitest'),'run','--root',str(dest),'--maxWorkers=1','--no-file-parallelism'],stdout=log,stderr=subprocess.STDOUT)
print('Published package tests exited',result.returncode,'; log: evidence/published-package-tests.log')
raise SystemExit(result.returncode)
