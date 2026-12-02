using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace LockdownLauncher
{
    internal sealed class LauncherConfig
    {
        public int PreferredPort = 3000;
        public bool ExplicitPort = false;
        public bool OpenBrowser = true;
    }

    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            LauncherConfig cfg = ParseArgs(args);
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string distDir = Path.GetFullPath(Path.Combine(baseDir, "dist"));
            string indexPath = Path.Combine(distDir, "index.html");

            if (!File.Exists(indexPath))
            {
                bool built = TryRunProductionBuild(baseDir);
                if (!built || !File.Exists(indexPath))
                {
                    MessageBox.Show(
                        "Cannot find 'dist\\index.html' and automatic build failed.\n\n" +
                        "Please run 'npm run build' in:\n" + baseDir,
                        "LOCKDOWN — Launch Error",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return;
                }
            }

            if (!cfg.ExplicitPort && IsLockdownAlreadyRunning(cfg.PreferredPort))
            {
                if (cfg.OpenBrowser)
                {
                    OpenUrl("http://localhost:" + cfg.PreferredPort + "/");
                }
                return;
            }

            StaticGameServer server = null;
            int minPort = cfg.PreferredPort;
            int maxPort = cfg.ExplicitPort ? cfg.PreferredPort : cfg.PreferredPort + 20;

            for (int port = minPort; port <= maxPort; port++)
            {
                try
                {
                    server = new StaticGameServer(distDir, port);
                    server.Start();
                    break;
                }
                catch (SocketException)
                {
                    if (server != null)
                    {
                        server.Dispose();
                        server = null;
                    }
                }
            }

            if (server == null)
            {
                MessageBox.Show(
                    "Unable to bind a local port between " + minPort + " and " + maxPort + ".",
                    "LOCKDOWN — Port Error",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            string gameUrl = "http://localhost:" + server.Port + "/";
            string lanIp = server.LanBound ? DetectLocalLanIp() : null;
            string lanUrl = string.IsNullOrEmpty(lanIp) ? null : "http://" + lanIp + ":" + server.Port + "/";
            if (cfg.OpenBrowser)
            {
                OpenUrl(gameUrl);
            }

            using (LauncherForm form = new LauncherForm(server, gameUrl, lanUrl))
            {
                Application.Run(form);
            }

            server.Dispose();
        }

        private static string DetectLocalLanIp()
        {
            try
            {
                NetworkInterface[] nics = NetworkInterface.GetAllNetworkInterfaces();
                for (int i = 0; i < nics.Length; i++)
                {
                    NetworkInterface nic = nics[i];
                    if (nic.OperationalStatus != OperationalStatus.Up) continue;
                    if (nic.NetworkInterfaceType == NetworkInterfaceType.Loopback ||
                        nic.NetworkInterfaceType == NetworkInterfaceType.Tunnel) continue;
                    IPInterfaceProperties props = nic.GetIPProperties();
                    foreach (UnicastIPAddressInformation ua in props.UnicastAddresses)
                    {
                        if (ua.Address.AddressFamily == AddressFamily.InterNetwork &&
                            !IPAddress.IsLoopback(ua.Address))
                        {
                            string s = ua.Address.ToString();
                            if (!s.StartsWith("169.254.", StringComparison.Ordinal))
                            {
                                return s;
                            }
                        }
                    }
                }
            }
            catch
            {
                // Ignore NIC enumeration errors
            }
            return null;
        }

        private static LauncherConfig ParseArgs(string[] args)
        {
            LauncherConfig cfg = new LauncherConfig();
            if (args == null) return cfg;

            for (int i = 0; i < args.Length; i++)
            {
                string arg = args[i];
                if (string.Equals(arg, "--no-browser", StringComparison.OrdinalIgnoreCase))
                {
                    cfg.OpenBrowser = false;
                }
                else if (string.Equals(arg, "--port", StringComparison.OrdinalIgnoreCase) && i + 1 < args.Length)
                {
                    int parsed;
                    if (int.TryParse(args[i + 1], out parsed) && parsed > 0 && parsed <= 65535)
                    {
                        cfg.PreferredPort = parsed;
                        cfg.ExplicitPort = true;
                        i++;
                    }
                }
            }
            return cfg;
        }

        private static bool TryRunProductionBuild(string baseDir)
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = "cmd.exe";
                psi.Arguments = "/c npm.cmd run build";
                psi.WorkingDirectory = baseDir;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;

                using (Process proc = Process.Start(psi))
                {
                    if (proc == null) return false;
                    proc.WaitForExit(180000);
                    return proc.ExitCode == 0;
                }
            }
            catch
            {
                return false;
            }
        }

        private static bool IsLockdownAlreadyRunning(int port)
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + "/");
                req.Method = "GET";
                req.Timeout = 700;
                req.ReadWriteTimeout = 700;
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                using (Stream s = resp.GetResponseStream())
                {
                    if (s == null) return false;
                    using (StreamReader sr = new StreamReader(s, Encoding.UTF8))
                    {
                        string html = sr.ReadToEnd();
                        return html.IndexOf("LOCKDOWN", StringComparison.OrdinalIgnoreCase) >= 0;
                    }
                }
            }
            catch
            {
                return false;
            }
        }

        internal static void OpenUrl(string url)
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo(url);
                psi.UseShellExecute = true;
                Process.Start(psi);
            }
            catch
            {
                // Ignore shell launch failures if user runs headless
            }
        }
    }

    internal sealed class CoOpRelayHub
    {
        private const int MaxQueueSize = 36;
        private static readonly TimeSpan RoomTtl = TimeSpan.FromMinutes(5);

        private sealed class QueuedMessage
        {
            public string FromPeer;
            public string RawPayloadJson;
        }

        private sealed class RoomState
        {
            public DateTime LastActivityUtc;
            public readonly Dictionary<string, List<QueuedMessage>> Queues = new Dictionary<string, List<QueuedMessage>>(StringComparer.Ordinal);
        }

        private readonly object _sync = new object();
        private readonly Dictionary<string, RoomState> _rooms = new Dictionary<string, RoomState>(StringComparer.OrdinalIgnoreCase);

        public string HandleRequest(string action, Dictionary<string, string> query, string method, string bodyJson, out int statusCode)
        {
            statusCode = 200;
            PruneStaleRooms();

            if (string.Equals(action, "ping", StringComparison.OrdinalIgnoreCase) && method == "GET")
            {
                return "{\"ok\":true}";
            }

            string roomCode = GetQuery(query, "room").ToUpperInvariant();

            if (string.Equals(action, "host", StringComparison.OrdinalIgnoreCase) && method == "POST")
            {
                if (string.IsNullOrEmpty(roomCode))
                {
                    statusCode = 400;
                    return "{\"ok\":false}";
                }
                lock (_sync)
                {
                    RoomState room;
                    if (!_rooms.TryGetValue(roomCode, out room))
                    {
                        room = new RoomState();
                        _rooms[roomCode] = room;
                    }
                    room.LastActivityUtc = DateTime.UtcNow;
                    if (!room.Queues.ContainsKey("HOST"))
                    {
                        room.Queues["HOST"] = new List<QueuedMessage>();
                    }
                }
                return "{\"ok\":true}";
            }

            if (string.Equals(action, "exists", StringComparison.OrdinalIgnoreCase) && method == "GET")
            {
                bool exists;
                lock (_sync)
                {
                    exists = !string.IsNullOrEmpty(roomCode) && _rooms.ContainsKey(roomCode);
                }
                return exists ? "{\"exists\":true}" : "{\"exists\":false}";
            }

            if (string.Equals(action, "poll", StringComparison.OrdinalIgnoreCase) && method == "GET")
            {
                string peerId = GetQuery(query, "peer");
                List<QueuedMessage> drained = null;
                lock (_sync)
                {
                    RoomState room;
                    if (!string.IsNullOrEmpty(roomCode) && !string.IsNullOrEmpty(peerId) && _rooms.TryGetValue(roomCode, out room))
                    {
                        room.LastActivityUtc = DateTime.UtcNow;
                        List<QueuedMessage> q;
                        if (room.Queues.TryGetValue(peerId, out q))
                        {
                            if (q.Count > 0)
                            {
                                drained = new List<QueuedMessage>(q);
                                q.Clear();
                            }
                        }
                        else
                        {
                            room.Queues[peerId] = new List<QueuedMessage>();
                        }
                    }
                }

                if (drained == null || drained.Count == 0)
                {
                    return "{\"messages\":[]}";
                }

                StringBuilder json = new StringBuilder(drained.Count * 192);
                json.Append("{\"messages\":[");
                for (int i = 0; i < drained.Count; i++)
                {
                    if (i > 0) json.Append(',');
                    json.Append("{\"from\":\"").Append(EscapeJson(drained[i].FromPeer)).Append("\",\"payload\":");
                    json.Append(drained[i].RawPayloadJson);
                    json.Append('}');
                }
                json.Append("]}");
                return json.ToString();
            }

            if (string.Equals(action, "send", StringComparison.OrdinalIgnoreCase) && method == "POST")
            {
                string fromPeer = GetQuery(query, "from");
                string toPeer = GetQuery(query, "to");
                string trimmedBody = string.IsNullOrEmpty(bodyJson) ? string.Empty : bodyJson.Trim();
                if (string.IsNullOrEmpty(roomCode) || string.IsNullOrEmpty(fromPeer) || string.IsNullOrEmpty(toPeer) || string.IsNullOrEmpty(trimmedBody))
                {
                    statusCode = 400;
                    return "{\"ok\":false}";
                }

                lock (_sync)
                {
                    RoomState room;
                    if (!_rooms.TryGetValue(roomCode, out room))
                    {
                        statusCode = 404;
                        return "{\"ok\":false}";
                    }
                    room.LastActivityUtc = DateTime.UtcNow;
                    if (!room.Queues.ContainsKey(fromPeer))
                    {
                        room.Queues[fromPeer] = new List<QueuedMessage>();
                    }

                    QueuedMessage msg = new QueuedMessage();
                    msg.FromPeer = fromPeer;
                    msg.RawPayloadJson = trimmedBody;

                    if (toPeer == "*")
                    {
                        foreach (KeyValuePair<string, List<QueuedMessage>> kvp in room.Queues)
                        {
                            if (kvp.Key != "HOST" && kvp.Key != fromPeer)
                            {
                                EnqueueCapped(kvp.Value, msg);
                            }
                        }
                    }
                    else
                    {
                        List<QueuedMessage> targetQueue;
                        if (!room.Queues.TryGetValue(toPeer, out targetQueue))
                        {
                            targetQueue = new List<QueuedMessage>();
                            room.Queues[toPeer] = targetQueue;
                        }
                        EnqueueCapped(targetQueue, msg);
                    }
                }
                return "{\"ok\":true}";
            }

            if (string.Equals(action, "leave", StringComparison.OrdinalIgnoreCase) && method == "POST")
            {
                string peerId = GetQuery(query, "peer");
                lock (_sync)
                {
                    RoomState room;
                    if (!string.IsNullOrEmpty(roomCode) && !string.IsNullOrEmpty(peerId) && _rooms.TryGetValue(roomCode, out room))
                    {
                        if (peerId == "HOST")
                        {
                            _rooms.Remove(roomCode);
                        }
                        else
                        {
                            room.Queues.Remove(peerId);
                        }
                    }
                }
                return "{\"ok\":true}";
            }

            statusCode = 404;
            return "{\"ok\":false}";
        }

        private void PruneStaleRooms()
        {
            DateTime cutoff = DateTime.UtcNow - RoomTtl;
            lock (_sync)
            {
                List<string> stale = null;
                foreach (KeyValuePair<string, RoomState> kvp in _rooms)
                {
                    if (kvp.Value.LastActivityUtc < cutoff)
                    {
                        if (stale == null) stale = new List<string>();
                        stale.Add(kvp.Key);
                    }
                }
                if (stale != null)
                {
                    for (int i = 0; i < stale.Count; i++)
                    {
                        _rooms.Remove(stale[i]);
                    }
                }
            }
        }

        private static void EnqueueCapped(List<QueuedMessage> queue, QueuedMessage msg)
        {
            if (queue.Count >= MaxQueueSize)
            {
                int snapIdx = -1;
                for (int i = 0; i < queue.Count; i++)
                {
                    if (queue[i].RawPayloadJson.IndexOf("\"SNAPSHOT\"", StringComparison.Ordinal) >= 0)
                    {
                        snapIdx = i;
                        break;
                    }
                }
                queue.RemoveAt(snapIdx >= 0 ? snapIdx : 0);
            }
            queue.Add(msg);
        }

        private static string GetQuery(Dictionary<string, string> query, string key)
        {
            string val;
            return query.TryGetValue(key, out val) ? val.Trim() : string.Empty;
        }

        private static string EscapeJson(string s)
        {
            if (string.IsNullOrEmpty(s)) return string.Empty;
            StringBuilder sb = new StringBuilder(s.Length);
            for (int i = 0; i < s.Length; i++)
            {
                char ch = s[i];
                if (ch == '\\') sb.Append("\\\\");
                else if (ch == '"') sb.Append("\\\"");
                else if (ch == '\r') sb.Append("\\r");
                else if (ch == '\n') sb.Append("\\n");
                else sb.Append(ch);
            }
            return sb.ToString();
        }
    }

    internal sealed class StaticGameServer : IDisposable
    {
        private static readonly Dictionary<string, string> MimeTypes = CreateMimeMap();
        private const int MaxRelayBodyBytes = 262144;

        private readonly string _distRoot;
        private readonly string _distRootPrefix;
        private TcpListener _listener;
        private readonly CoOpRelayHub _relay = new CoOpRelayHub();
        private volatile bool _running;
        private Thread _acceptThread;

        public int Port { get; private set; }
        public bool LanBound { get; private set; }

        public StaticGameServer(string distRoot, int port)
        {
            _distRoot = Path.GetFullPath(distRoot);
            _distRootPrefix = _distRoot.EndsWith(Path.DirectorySeparatorChar.ToString(), StringComparison.Ordinal)
                ? _distRoot
                : _distRoot + Path.DirectorySeparatorChar;
            Port = port;
            _listener = new TcpListener(IPAddress.Any, port);
            LanBound = true;
        }

        public void Start()
        {
            try
            {
                _listener.Start();
            }
            catch (SocketException)
            {
                _listener = new TcpListener(IPAddress.Loopback, Port);
                _listener.Start();
                LanBound = false;
            }
            _running = true;
            _acceptThread = new Thread(delegate () { AcceptLoop(_listener); });
            _acceptThread.IsBackground = true;
            _acceptThread.Start();
        }

        public void Dispose()
        {
            _running = false;
            try
            {
                _listener.Stop();
            }
            catch
            {
                // Ignore listener stop race
            }
        }

        private void AcceptLoop(TcpListener activeListener)
        {
            while (_running)
            {
                try
                {
                    TcpClient client = activeListener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(HandleClient, client);
                }
                catch
                {
                    if (!_running) break;
                }
            }
        }

        private void HandleClient(object state)
        {
            using (TcpClient client = (TcpClient)state)
            {
                try
                {
                    client.ReceiveTimeout = 5000;
                    client.SendTimeout = 15000;
                    using (NetworkStream stream = client.GetStream())
                    {
                        string requestLine;
                        Dictionary<string, string> headers;
                        byte[] preBufferedBody;
                        if (!ReadHttpRequest(stream, out requestLine, out headers, out preBufferedBody))
                        {
                            return;
                        }

                        string[] parts = requestLine.Split(' ');
                        if (parts.Length < 2)
                        {
                            WriteSimpleError(stream, 400, "Bad Request");
                            return;
                        }

                        string method = parts[0].ToUpperInvariant();
                        string rawTarget = parts[1];
                        int hIdx = rawTarget.IndexOf('#');
                        if (hIdx >= 0) rawTarget = rawTarget.Substring(0, hIdx);

                        string queryString = string.Empty;
                        int qIdx = rawTarget.IndexOf('?');
                        if (qIdx >= 0)
                        {
                            queryString = rawTarget.Substring(qIdx + 1);
                            rawTarget = rawTarget.Substring(0, qIdx);
                        }

                        if (rawTarget.StartsWith("/__coop/", StringComparison.Ordinal))
                        {
                            if (method == "OPTIONS")
                            {
                                WriteJsonResponse(stream, 200, "OK", "{\"ok\":true}");
                                return;
                            }
                            string action = rawTarget.Substring("/__coop/".Length);
                            Dictionary<string, string> query = ParseQueryString(queryString);
                            string bodyText = method == "POST" ? ReadRequestBody(stream, headers, preBufferedBody) : string.Empty;
                            int code;
                            string jsonResp = _relay.HandleRequest(action, query, method, bodyText, out code);
                            string reason = code == 200 ? "OK" : code == 400 ? "Bad Request" : "Not Found";
                            WriteJsonResponse(stream, code, reason, jsonResp);
                            return;
                        }

                        if (method != "GET" && method != "HEAD")
                        {
                            WriteSimpleError(stream, 405, "Method Not Allowed");
                            return;
                        }

                        string relPath = Uri.UnescapeDataString(rawTarget).TrimStart('/');
                        if (string.IsNullOrEmpty(relPath))
                        {
                            relPath = "index.html";
                        }

                        string osRel = relPath.Replace('/', Path.DirectorySeparatorChar);
                        string candidatePath = Path.GetFullPath(Path.Combine(_distRoot, osRel));

                        if (!candidatePath.StartsWith(_distRootPrefix, StringComparison.OrdinalIgnoreCase))
                        {
                            WriteSimpleError(stream, 403, "Forbidden");
                            return;
                        }

                        if (Directory.Exists(candidatePath))
                        {
                            candidatePath = Path.Combine(candidatePath, "index.html");
                        }
                        else if (!File.Exists(candidatePath))
                        {
                            if (!Path.HasExtension(relPath))
                            {
                                candidatePath = Path.Combine(_distRoot, "index.html");
                            }
                            else
                            {
                                WriteSimpleError(stream, 404, "Not Found");
                                return;
                            }
                        }

                        if (!File.Exists(candidatePath))
                        {
                            WriteSimpleError(stream, 404, "Not Found");
                            return;
                        }

                        ServeFile(stream, candidatePath, method == "HEAD", headers);
                    }
                }
                catch
                {
                    // Client disconnected or aborted
                }
            }
        }

        private static bool ReadHttpRequest(
            NetworkStream stream,
            out string requestLine,
            out Dictionary<string, string> headers,
            out byte[] preBufferedBody
        )
        {
            requestLine = null;
            headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            preBufferedBody = new byte[0];

            List<byte> buffer = new List<byte>(512);
            byte[] one = new byte[1];
            int matchState = 0;

            while (buffer.Count < 16384)
            {
                int read = stream.Read(one, 0, 1);
                if (read <= 0) return false;
                byte b = one[0];
                buffer.Add(b);

                if (matchState == 0 && b == '\r') matchState = 1;
                else if (matchState == 1 && b == '\n') matchState = 2;
                else if (matchState == 2 && b == '\r') matchState = 3;
                else if (matchState == 3 && b == '\n') break;
                else matchState = (b == '\r') ? 1 : 0;
            }

            string rawHeader = Encoding.ASCII.GetString(buffer.ToArray());
            string[] lines = rawHeader.Split(new[] { "\r\n" }, StringSplitOptions.RemoveEmptyEntries);
            if (lines.Length == 0) return false;

            requestLine = lines[0];
            for (int i = 1; i < lines.Length; i++)
            {
                int colon = lines[i].IndexOf(':');
                if (colon > 0)
                {
                    string key = lines[i].Substring(0, colon).Trim();
                    string val = lines[i].Substring(colon + 1).Trim();
                    headers[key] = val;
                }
            }
            return true;
        }

        private static string ReadRequestBody(
            NetworkStream stream,
            Dictionary<string, string> headers,
            byte[] preBufferedBody
        )
        {
            string lenStr;
            int contentLength = 0;
            if (headers.TryGetValue("Content-Length", out lenStr))
            {
                int.TryParse(lenStr.Trim(), out contentLength);
            }
            if (contentLength <= 0 || contentLength > MaxRelayBodyBytes)
            {
                return string.Empty;
            }

            byte[] body = new byte[contentLength];
            int copied = Math.Min(preBufferedBody.Length, contentLength);
            if (copied > 0)
            {
                Buffer.BlockCopy(preBufferedBody, 0, body, 0, copied);
            }
            int offset = copied;
            while (offset < contentLength)
            {
                int read = stream.Read(body, offset, contentLength - offset);
                if (read <= 0) break;
                offset += read;
            }
            return Encoding.UTF8.GetString(body, 0, offset);
        }

        private static Dictionary<string, string> ParseQueryString(string query)
        {
            Dictionary<string, string> map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            if (string.IsNullOrEmpty(query)) return map;
            string[] pairs = query.Split('&');
            for (int i = 0; i < pairs.Length; i++)
            {
                string pair = pairs[i];
                if (string.IsNullOrEmpty(pair)) continue;
                int eq = pair.IndexOf('=');
                if (eq < 0)
                {
                    map[Uri.UnescapeDataString(pair)] = string.Empty;
                }
                else
                {
                    string k = Uri.UnescapeDataString(pair.Substring(0, eq));
                    string v = Uri.UnescapeDataString(pair.Substring(eq + 1));
                    map[k] = v;
                }
            }
            return map;
        }

        private static void WriteJsonResponse(NetworkStream stream, int code, string reason, string json)
        {
            byte[] body = Encoding.UTF8.GetBytes(json);
            StringBuilder sb = new StringBuilder();
            sb.Append("HTTP/1.1 ").Append(code).Append(' ').Append(reason).Append("\r\n");
            sb.Append("Content-Type: application/json; charset=utf-8\r\n");
            sb.Append("Content-Length: ").Append(body.Length).Append("\r\n");
            sb.Append("Cache-Control: no-store\r\n");
            sb.Append("Access-Control-Allow-Origin: *\r\n");
            sb.Append("Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n");
            sb.Append("Access-Control-Allow-Headers: Content-Type\r\n");
            sb.Append("Connection: close\r\n\r\n");
            byte[] hdr = Encoding.ASCII.GetBytes(sb.ToString());
            stream.Write(hdr, 0, hdr.Length);
            stream.Write(body, 0, body.Length);
            stream.Flush();
        }

        private static void ServeFile(
            NetworkStream stream,
            string filePath,
            bool headOnly,
            Dictionary<string, string> requestHeaders
        )
        {
            FileInfo info = new FileInfo(filePath);
            long totalLen = info.Length;
            string mime = GetMimeType(filePath);

            long start = 0;
            long end = totalLen - 1;
            bool isPartial = false;

            string rangeVal;
            if (totalLen > 0 && requestHeaders.TryGetValue("Range", out rangeVal))
            {
                long parsedStart;
                long parsedEnd;
                if (TryParseRange(rangeVal, totalLen, out parsedStart, out parsedEnd))
                {
                    start = parsedStart;
                    end = parsedEnd;
                    isPartial = true;
                }
                else
                {
                    StringBuilder invalidHdr = new StringBuilder();
                    invalidHdr.Append("HTTP/1.1 416 Range Not Satisfiable\r\n");
                    invalidHdr.Append("Content-Range: bytes */").Append(totalLen).Append("\r\n");
                    invalidHdr.Append("Content-Length: 0\r\n");
                    invalidHdr.Append("Connection: close\r\n\r\n");
                    byte[] invalidBytes = Encoding.ASCII.GetBytes(invalidHdr.ToString());
                    stream.Write(invalidBytes, 0, invalidBytes.Length);
                    stream.Flush();
                    return;
                }
            }

            long contentLength = totalLen == 0 ? 0 : (end - start + 1);
            StringBuilder sb = new StringBuilder();
            sb.Append(isPartial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
            sb.Append("Content-Type: ").Append(mime).Append("\r\n");
            sb.Append("Content-Length: ").Append(contentLength).Append("\r\n");
            sb.Append("Accept-Ranges: bytes\r\n");
            sb.Append("Cache-Control: no-cache\r\n");
            if (isPartial)
            {
                sb.Append("Content-Range: bytes ").Append(start).Append('-').Append(end).Append('/').Append(totalLen).Append("\r\n");
            }
            sb.Append("Connection: close\r\n\r\n");

            byte[] headerBytes = Encoding.ASCII.GetBytes(sb.ToString());
            stream.Write(headerBytes, 0, headerBytes.Length);

            if (!headOnly && contentLength > 0)
            {
                using (FileStream fs = new FileStream(filePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
                {
                    fs.Seek(start, SeekOrigin.Begin);
                    byte[] chunk = new byte[65536];
                    long remaining = contentLength;
                    while (remaining > 0)
                    {
                        int toRead = (int)Math.Min(chunk.Length, remaining);
                        int read = fs.Read(chunk, 0, toRead);
                        if (read <= 0) break;
                        stream.Write(chunk, 0, read);
                        remaining -= read;
                    }
                }
            }
            stream.Flush();
        }

        private static bool TryParseRange(string headerValue, long totalLength, out long start, out long end)
        {
            start = 0;
            end = totalLength - 1;
            if (string.IsNullOrEmpty(headerValue) || !headerValue.StartsWith("bytes=", StringComparison.OrdinalIgnoreCase))
            {
                return false;
            }

            string spec = headerValue.Substring(6).Trim();
            int commaIdx = spec.IndexOf(',');
            if (commaIdx >= 0) spec = spec.Substring(0, commaIdx).Trim();

            int dashIdx = spec.IndexOf('-');
            if (dashIdx < 0) return false;

            string left = spec.Substring(0, dashIdx).Trim();
            string right = spec.Substring(dashIdx + 1).Trim();

            if (left.Length == 0)
            {
                long suffixLen;
                if (!long.TryParse(right, out suffixLen) || suffixLen <= 0) return false;
                start = Math.Max(0, totalLength - suffixLen);
                end = totalLength - 1;
                return start <= end;
            }

            if (!long.TryParse(left, out start) || start < 0 || start >= totalLength)
            {
                return false;
            }

            if (right.Length == 0)
            {
                end = totalLength - 1;
                return true;
            }

            if (!long.TryParse(right, out end) || end < start)
            {
                return false;
            }

            if (end >= totalLength) end = totalLength - 1;
            return true;
        }

        private static void WriteSimpleError(NetworkStream stream, int code, string reason)
        {
            byte[] body = Encoding.UTF8.GetBytes(code + " " + reason);
            string headers =
                "HTTP/1.1 " + code + " " + reason + "\r\n" +
                "Content-Type: text/plain; charset=utf-8\r\n" +
                "Content-Length: " + body.Length + "\r\n" +
                "Connection: close\r\n\r\n";
            byte[] headerBytes = Encoding.ASCII.GetBytes(headers);
            stream.Write(headerBytes, 0, headerBytes.Length);
            stream.Write(body, 0, body.Length);
            stream.Flush();
        }

        private static string GetMimeType(string path)
        {
            string ext = Path.GetExtension(path);
            string mime;
            if (!string.IsNullOrEmpty(ext) && MimeTypes.TryGetValue(ext.ToLowerInvariant(), out mime))
            {
                return mime;
            }
            return "application/octet-stream";
        }

        private static Dictionary<string, string> CreateMimeMap()
        {
            Dictionary<string, string> map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            map[".html"] = "text/html; charset=utf-8";
            map[".htm"] = "text/html; charset=utf-8";
            map[".js"] = "application/javascript; charset=utf-8";
            map[".mjs"] = "application/javascript; charset=utf-8";
            map[".css"] = "text/css; charset=utf-8";
            map[".json"] = "application/json; charset=utf-8";
            map[".webmanifest"] = "application/manifest+json";
            map[".png"] = "image/png";
            map[".jpg"] = "image/jpeg";
            map[".jpeg"] = "image/jpeg";
            map[".webp"] = "image/webp";
            map[".svg"] = "image/svg+xml";
            map[".ico"] = "image/x-icon";
            map[".mp3"] = "audio/mpeg";
            map[".wav"] = "audio/wav";
            map[".ogg"] = "audio/ogg";
            map[".ttf"] = "font/ttf";
            map[".woff"] = "font/woff";
            map[".woff2"] = "font/woff2";
            map[".txt"] = "text/plain; charset=utf-8";
            return map;
        }
    }

    internal sealed class LauncherForm : Form
    {
        private readonly StaticGameServer _server;
        private readonly string _gameUrl;
        private readonly string _lanUrl;

        public LauncherForm(StaticGameServer server, string gameUrl, string lanUrl)
        {
            _server = server;
            _gameUrl = gameUrl;
            _lanUrl = lanUrl;

            bool hasLan = !string.IsNullOrEmpty(_lanUrl);

            Text = "LOCKDOWN — Ironwood Penitentiary";
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(460, hasLan ? 255 : 215);
            BackColor = Color.FromArgb(17, 12, 11);
            ForeColor = Color.FromArgb(240, 232, 221);

            try
            {
                Icon assoc = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
                if (assoc != null) Icon = assoc;
            }
            catch
            {
                // Ignore icon extraction errors
            }

            Panel topBar = new Panel();
            topBar.Dock = DockStyle.Top;
            topBar.Height = 6;
            topBar.BackColor = Color.FromArgb(242, 100, 25);

            Label titleLabel = new Label();
            titleLabel.Text = "LOCKDOWN — IRONWOOD PENITENTIARY";
            titleLabel.Font = new Font("Segoe UI", 12.5f, FontStyle.Bold);
            titleLabel.ForeColor = Color.FromArgb(244, 185, 66);
            titleLabel.Location = new Point(20, 22);
            titleLabel.Size = new Size(420, 28);

            Label subtitleLabel = new Label();
            subtitleLabel.Text = hasLan
                ? "Local & LAN Co-op server active in your default browser."
                : "Local game server is active in your default browser.";
            subtitleLabel.Font = new Font("Segoe UI", 9.5f, FontStyle.Regular);
            subtitleLabel.ForeColor = Color.FromArgb(214, 200, 186);
            subtitleLabel.Location = new Point(22, 54);
            subtitleLabel.Size = new Size(416, 22);

            Label urlLabel = new Label();
            urlLabel.Text = "LOCAL :  " + _gameUrl;
            urlLabel.Font = new Font("Consolas", 10f, FontStyle.Bold);
            urlLabel.ForeColor = Color.FromArgb(242, 100, 25);
            urlLabel.BackColor = Color.FromArgb(12, 8, 7);
            urlLabel.BorderStyle = BorderStyle.FixedSingle;
            urlLabel.TextAlign = ContentAlignment.MiddleLeft;
            urlLabel.Padding = new Padding(10, 0, 0, 0);
            urlLabel.Location = new Point(22, 84);
            urlLabel.Size = new Size(416, 32);

            int yOffset = 122;
            Label lanLabel = null;
            if (hasLan)
            {
                lanLabel = new Label();
                lanLabel.Text = "LAN CO-OP :  " + _lanUrl;
                lanLabel.Font = new Font("Consolas", 9.5f, FontStyle.Bold);
                lanLabel.ForeColor = Color.FromArgb(244, 185, 66);
                lanLabel.BackColor = Color.FromArgb(12, 8, 7);
                lanLabel.BorderStyle = BorderStyle.FixedSingle;
                lanLabel.TextAlign = ContentAlignment.MiddleLeft;
                lanLabel.Padding = new Padding(10, 0, 0, 0);
                lanLabel.Location = new Point(22, 122);
                lanLabel.Size = new Size(416, 32);
                yOffset = 162;
            }

            Label hintLabel = new Label();
            hintLabel.Text = "Keep this window open while playing. Close it to stop the server.";
            hintLabel.Font = new Font("Segoe UI", 8.5f, FontStyle.Regular);
            hintLabel.ForeColor = Color.FromArgb(156, 142, 132);
            hintLabel.Location = new Point(22, yOffset);
            hintLabel.Size = new Size(416, 20);

            int btnY = yOffset + 32;
            Button openBtn = new Button();
            openBtn.Text = "OPEN IN BROWSER";
            openBtn.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            openBtn.FlatStyle = FlatStyle.Flat;
            openBtn.FlatAppearance.BorderColor = Color.FromArgb(244, 185, 66);
            openBtn.BackColor = Color.FromArgb(184, 28, 20);
            openBtn.ForeColor = Color.White;
            openBtn.Cursor = Cursors.Hand;
            openBtn.Location = new Point(22, btnY);
            openBtn.Size = new Size(202, 36);
            openBtn.Click += delegate { Program.OpenUrl(_gameUrl); };

            Button stopBtn = new Button();
            stopBtn.Text = "STOP & EXIT";
            stopBtn.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            stopBtn.FlatStyle = FlatStyle.Flat;
            stopBtn.FlatAppearance.BorderColor = Color.FromArgb(90, 59, 44);
            stopBtn.BackColor = Color.FromArgb(28, 20, 18);
            stopBtn.ForeColor = Color.FromArgb(227, 215, 203);
            stopBtn.Cursor = Cursors.Hand;
            stopBtn.Location = new Point(236, btnY);
            stopBtn.Size = new Size(202, 36);
            stopBtn.Click += delegate { Close(); };

            Controls.Add(topBar);
            Controls.Add(titleLabel);
            Controls.Add(subtitleLabel);
            Controls.Add(urlLabel);
            if (lanLabel != null) Controls.Add(lanLabel);
            Controls.Add(hintLabel);
            Controls.Add(openBtn);
            Controls.Add(stopBtn);

            FormClosed += delegate { _server.Dispose(); };
        }
    }
}
