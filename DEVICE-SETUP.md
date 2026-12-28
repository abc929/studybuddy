# Cloudberry Academy — free device installation and alarm setup

This change keeps the existing GitHub Pages app, Firebase project, student/parent role permissions and schoolwork schema. It does not create a native App Store app, paid subscription, or new Firebase database.

## Install on devices
- iPad: while connected to Wi-Fi, open the same StudyBuddy URL in Safari; Share → Add to Home Screen; enable Open as Web App if offered. Open the new Cloudberry icon, sign in with the existing student account, and verify the existing dated schoolwork. Keep the original Safari browser data until Mom confirms all work is present.
- Samsung: open the URL in Chrome; menu → Add to Home screen / Install app. Sign in as the existing parent.
- Computer: use the existing URL, or the Chrome/Edge install option where available.

## Real 11 a.m. school alarm
Use the iPad's Clock app: Alarms → + → 11:00 AM → Repeat Monday through Friday → label "Good morning, Gabriella! It's time to start Cloudberry Academy." Select an audible ringtone. Turn off or skip the alarm on explicitly designated school holidays; do not assume every federal holiday is a school holiday. Test the alarm with the iPad locked. The Clock label is not a spoken greeting. The web app cannot guarantee a timed offline background alarm, speech, or automatic changes to Clock's holiday schedule. The pure date helper is a tested foundation for future app-controlled alarms, not a scheduled alarm itself.

## Connection and data preservation
The public static app shell is cached only after a successful first online load. No Firebase endpoints, Google OAuth requests, actual student responses, or arbitrary private URLs enter the service-worker cache. The red banner and Firebase gate pause new sync attempts when the browser reports an offline connection (and an explicitly cellular iPad transport if available); a browser cannot reliably distinguish Wi-Fi from cellular or validate internet service. Keep the application open if working during a disconnection; already locked questions may be available, new assignments require server authorization. Full cold-start offline lessons and authenticated writes from a closed app are not promised. On return, the app retries known pending local work while running, and cloud status must indicate successful server acknowledgement. Mom's server verification remains independent.

## Release acceptance
1. Run the unit tests for connection, holiday logic and service-worker routing. Run all existing regression checks.
2. On iPad and Samsung: sign in with the correct separate roles while online; confirm exact assignments and existing work without clearing old data.
3. In student preview/test data: disconnect Wi-Fi, confirm the red banner and lack of new cloud write attempts; reconnect, keep app open, verify actual server receipt from Mom View. Do not run this test on real records without Angela's permission.
4. Test alarm while iPad locked and offline; skip explicitly designated holidays.
5. Verify the longer mascot reaction and division place-value pictures without changing grades or assignment IDs.
6. If any real-device checks fail, leave browser workflow intact and revert the preview instead of removing local data.

## Future native app
A native iPad app can use OS local alarms/AlarmKit where supported and a native Wi-Fi path monitor; verify the device's OS, permissions and signed distribution before claiming it is available. Native Google sign-in must use a supported system authentication flow; never move child data into a public or unauthenticated app. Explicitly supplied holiday dates govern the calendar. Keep content activities original or access publisher material privately with appropriate rights; no public copies of free-but-copyrighted course assets.
