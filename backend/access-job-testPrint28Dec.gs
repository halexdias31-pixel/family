/* @family. — access-job-testPrint28Dec.gs ONE TEST PRINT (owner, 28 Dec: "printing only may email"): a one-page PDF saying "@family test print"
   sent once through the one mail door (people.gs mailSend_) as the owner's own print, to the Script Property EPSON_PRINT_EMAIL alone
   (settings.json mail.printOnly). The address is never logged, returned or said. Done once: the Script Property TEST_PRINT_28DEC marks it. because: owner */
const TP_ = { mark: 'TEST_PRINT_28DEC', words: '@family test print' };
function tpPdf_() {
  const html = '<html><body style="font-family:sans-serif;text-align:center;padding-top:200px"><h1>' + TP_.words + '</h1></body></html>';
  return Utilities.newBlob(html, 'text/html', 'family-test-print.html').getAs('application/pdf').setName('family-test-print.pdf');
}
function tpRun_() {
  const P = PropertiesService.getScriptProperties();
  if (P.getProperty(TP_.mark)) return 'already sent';
  const to = epsonAddress_();
  if (!to) return 'no printer address set';
  const sent = mailSend_({ to, print: EPSON_PROP_, subject: TP_.words, body: BRAND_NAME, name: BRAND_NAME, attachments: [tpPdf_()] }, false);
  if (sent === false) return 'the mail door refused it';
  P.setProperty(TP_.mark, new Date().toISOString());
  return 'sent';
}
function proofTestPrint_() { return PropertiesService.getScriptProperties().getProperty(TP_.mark) ? '' : 'not sent yet'; }
