import assert from "node:assert/strict";
import test from "node:test";
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";

test("TestFlight uploads the exported IPA regardless of its name and rejects missing or ambiguous exports",()=>{
 const workflow=readFileSync(new URL("../.github/workflows/testflight.yml",import.meta.url),"utf8").replaceAll("\r\n","\n");
 const upload=workflow.match(/^          (?:shopt -s nullglob\n[\s\S]*?)?fastlane run upload_to_testflight[^\n]*/m)?.[0];
 assert.ok(upload,"Upload command must exist");
 const directory=mkdtempSync(path.join(tmpdir(),"rollspot-upload-test-"));
 const run=()=>spawnSync("bash",["-c",`set -euo pipefail
 RUNNER_TEMP=.
 fastlane() {
  for argument in "$@"; do
   case "$argument" in ipa:*) test -f "\${argument#ipa:}" || return 1; printf '%s\\n' "$argument";; esac
  done
 }
 ${upload}`],{cwd:directory,encoding:"utf8"});
 try{
  mkdirSync(path.join(directory,"export"));
  writeFileSync(path.join(directory,"export","Rollspot Release.ipa"),"");
  const success=run();
  assert.equal(success.status,0,success.stderr);
  assert.match(success.stdout,/ipa:\.\/export\/Rollspot Release\.ipa/);
  writeFileSync(path.join(directory,"export","Other.ipa"),"");
  assert.notEqual(run().status,0,"Ambiguous exports must not upload");
  rmSync(path.join(directory,"export","Other.ipa"));
  rmSync(path.join(directory,"export","Rollspot Release.ipa"));
  assert.notEqual(run().status,0,"Missing exports must not upload");
 }finally{rmSync(directory,{recursive:true,force:true})}
});
