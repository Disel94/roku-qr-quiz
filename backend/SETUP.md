# Setup guide: connect the quiz to a Google Sheet

You need a computer and a Google account. It is free.

1. **Make the Sheet.** Open https://sheets.new and name it `Roku quiz results`.
2. **Open the script editor.** In the Sheet, click **Extensions > Apps Script**. A new tab opens.
3. **Paste the code.** Open https://raw.githubusercontent.com/Disel94/roku-qr-quiz/main/backend/Code.gs , press **Ctrl+A**, then **Ctrl+C**. In the script editor, delete the code that is there, press **Ctrl+V**, then click the **Save** icon.
4. **Run it once.** At the top, choose **setup** in the list of functions and click **Run**. Google asks for permission: click **Review permissions** and choose your account. If you see "Google hasn't verified this app", click **Advanced**, then **Go to (project name)**. Then click **Allow**. This is your own script, and it can only open this one Sheet.
5. **Fill in the tabs.** Go back to the Sheet. In **Prizes**, type each prize and how many you have. In **Settings**, see or change the results password and the win chance.
6. **Put it online.** In the script editor, click **Deploy > New deployment**. Click the gear icon and choose **Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy**.
7. **Send me the link.** Copy the **Web app URL** (it ends in `/exec`) and send it to me. Do not send the password.

I then put the link into the website. The DEMO badge goes away, and we do one test quiz together.

## Good to know

- **Who can see results:** anyone with the results password can use the results page. Give it to the managers who need it. To change it, type a new one in **Settings** (at least 8 characters).
- **Do not share the Sheet itself** with people who only need results. It shows the password.
- **Prizes:** the number goes down by 1 after each win. At 0, that prize cannot be won. Change the numbers at any time.
- **To pause the draw,** set the win chance to 0.
- **To delete someone's data,** delete their row in **Results**.
- **"Anyone" is not in the list?** Your work account may block it. Ask your IT team, or use another Google account that Channel Assist agrees to.
- **If the code changes later:** paste the new code, then click **Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy**. The link stays the same.
