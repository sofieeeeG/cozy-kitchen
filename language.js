"use strict";
// 固定界面文案集中维护。用户录入的文本节点通过 data-i18n-ignore 保留原文。
const uiDictionary=new Map(`
好友⇢Friends
好友厨房⇢Friends’ kitchens
美食、小日常，还有远方的朋友。⇢Good food, little moments, faraway friends.
好友分享与隐私⇢Friend sharing and privacy
默认不分享。开启后仅上传食物名称、外观和摆放位置，药片不会上传。⇢Sharing is off by default. Only food names, appearance and placement are uploaded. Medicines are excluded.
好友服务尚未配置。⇢Friend services have not been configured yet.
请先在好友页面登录。⇢Sign in on the Friends page first.
当前账号已开放好友分享。⇢Your account is sharing its fridge with friends.
当前账号未开放好友分享。⇢Your account is not sharing its fridge.
分享此设备的冰箱⇢Share this device’s fridge
将当前设备的食物名称和摆放位置分享给已接受的好友？这会替换账号已有的分享内容。⇢Share this device’s food names and placement with accepted friends? This replaces the account’s existing shared snapshot.
立即同步冰箱⇢Sync fridge now
冰箱已同步。⇢Fridge synced.
冰箱同步失败，请在设置中重试。⇢Fridge sync failed. Please retry in Settings.
关闭好友分享⇢Stop sharing
关闭分享后，好友将无法查看你的冰箱。继续吗？⇢Friends will no longer be able to view your fridge. Continue?
登录或注册⇢Sign in or register
登录仅用于好友功能，本地厨房无需账号。⇢An account is only needed for friends. Your local kitchen works without one.
邮箱⇢Email
密码⇢Password
登录⇢Sign in
注册账号⇢Create account
请检查邮箱并点击确认链接，然后返回登录。⇢Check your email for the confirmation link, then return to sign in.
我的好友资料⇢My friend profile
好友 ID 可发给朋友，用于发送好友申请。⇢Share your friend ID so friends can send you a request.
昵称⇢Nickname
头像⇢Avatar
保存资料⇢Save profile
资料已保存。⇢Profile saved.
退出登录⇢Sign out
添加好友⇢Add a friend
好友 ID⇢Friend ID
发送申请⇢Send request
搜索好友⇢Find friend
未找到这个好友 ID。⇢No user found with that friend ID.
刷新好友列表⇢Refresh friends
好友申请已发送。⇢Friend request sent.
重试⇢Retry
好友申请⇢Friend requests
暂无好友申请。⇢No friend requests.
接受⇢Accept
拒绝⇢Decline
等待对方确认⇢Awaiting confirmation
我的好友⇢My friends
还没有好友。⇢No friends yet.
来看看好友分享的冰箱。⇢A little peek into their fridge.
访问冰箱⇢Visit Fridge
删除好友⇢Remove friend
确定删除这位好友吗？⇢Remove this friend?
我的小纸条⇢My little notes
查看我的小纸条⇢View my little notes
返回好友列表⇢Back to friends
返回自己的冰箱⇢Back to my fridge
只读访问 · 仅展示主人主动分享的内容。⇢Read-only view · Only content shared by the owner is shown.
这位好友尚未开放冰箱分享。⇢This friend has not shared their fridge.
小纸条⇢Little Notes
编辑⇢Edit
保存⇢Save
取消⇢Cancel
删除⇢Delete
确定删除这张小纸条吗？⇢Delete this little note?
写一张小纸条⇢Write a little note
贴上小纸条⇢Post note
连接好友服务失败，请检查网络后重试。本地功能仍可使用。⇢Could not connect to friends. Check your connection and retry. Local features still work.
登录已失效，请重新登录。⇢Your session expired. Please sign in again.
登录或注册失败，请检查邮箱、密码和邮件确认状态。⇢Sign-in or registration failed. Check your email, password and confirmation status.
申请已存在，请刷新好友列表。⇢This request already exists. Refresh your friends list.
操作未完成，请检查权限或稍后重试。⇢The action could not be completed. Check permissions or try again later.
添加到主屏幕⇢Add to Home Screen
在手机上像应用一样打开 Cozy Kitchen。⇢Open Cozy Kitchen like an app on your phone.
安装应用⇢Install app
iPhone 和 iPad 请在 Safari 中点分享，再选择添加到主屏幕。Android 请在浏览器菜单中选择安装应用或添加到主屏幕。⇢On iPhone or iPad, tap Share in Safari, then Add to Home Screen. On Android, choose Install app or Add to Home screen from the browser menu.
我的小冰箱⇢My Little Fridge
温柔厨房⇢Cozy Kitchen
惬意小厨⇢Cozy Kitchen
给食材找个舒服的家。⇢A cozy home for your ingredients.
冰箱⇢Fridge
花费⇢Spending
吃什么⇢Recipes
营养记录⇢Nutrition
健康管理⇢Health
设置⇢Settings
▣ 冰箱⇢▣ Fridge
￥ 花费⇢￥ Spending
♨ 吃什么⇢♨ Recipes
⚙ 设置⇢⚙ Settings
＋ 添加食材⇢＋ Add food
＋ 添加柜子⇢＋ Add cabinet
⇅ 调换冷藏冷冻⇢⇅ Swap fridge sections
保质期提醒仅供参考，请以食物实际状态为准。⇢Expiry reminders are for reference. Check the actual condition of food.
单击食材有反馈，双击可编辑。拖动食材可以摆放，拖给小女孩表示吃完。⇢Tap food for feedback, double-tap to edit. Drag to arrange or to the girl to mark as eaten.
小冰箱⇢Fridge
纸箱⇢Box
暂时放这里⇢Temporary storage
有要扔的吗？⇢Anything to throw away?
垃圾桶⇢Bin
拖入表示扔掉⇢Drag here to discard
我饿啦～⇢I'm hungry!
吃完啦⇢All eaten
拖给小女孩⇢Drag to the girl
花费明细⇢Spending details
查看月份⇢View month
汇率仅用于参考。联网查询只发送币种和日期，来源为 Frankfurter。⇢Exchange rates are for reference. Online requests send only currencies and dates to Frankfurter.
食谱便签⇢Recipe notebook
＋ 新增食谱⇢＋ Add recipe
今天吃了⇢Food log
＋ 记录一餐⇢＋ Log a meal
按实际吃下的量记录，营养数值为估计值。⇢Log the amount actually eaten. Nutrition values are estimates.
最近一周营养趋势⇢Nutrition over the last week
查看指标⇢Metric
热量⇢Calories
蛋白质⇢Protein
碳水⇢Carbohydrates
脂肪⇢Fat
每日营养目标⇢Daily nutrition goals
保存目标⇢Save goals
每周营养报告⇢Weekly nutrition report
体重管理⇢Weight management
身高（cm）⇢Height (cm)
年龄⇢Age
性别⇢Sex
暂不填写⇢Prefer not to specify
女性⇢Female
男性⇢Male
活动量⇢Activity level
久坐为主⇢Mostly sedentary
轻活动⇢Light activity
中等活动⇢Moderate activity
较多活动⇢High activity
体重目标（kg，可选）⇢Weight goal (kg, optional)
每日热量目标（可选）⇢Daily calorie goal (optional)
保存个人设置⇢Save profile
记录日期⇢Log date
体重（kg）⇢Weight (kg)
记录体重⇢Log weight
每周平均体重⇢Weekly average weight
运动管理⇢Activity log
室内 · 瑜伽垫 · 初学者。按自己的舒适程度选择。⇢Indoor, yoga mat, beginner. Choose what feels comfortable.
每周次数目标⇢Weekly session goal
日期⇢Date
本次时长（分钟）⇢Session duration (minutes)
已完成本次运动⇢Session completed
保存运动记录⇢Save activity
语言⇢Language
界面语言⇢Interface language
简体中文⇢Simplified Chinese
English⇢English
外观设置⇢Appearance
页面主题⇢Theme
淡绿⇢Light green
淡紫⇢Light purple
淡粉⇢Light pink
奶油⇢Cream
淡蓝⇢Light blue
深色⇢Dark
背景调色⇢Background color
恢复默认⇢Restore default
新食材默认文字颜色⇢Default food text color
新食材默认字体⇢Default food font
文楷 · Caveat⇢Regular script
手写书法 · Kalam⇢Handwritten
卡通圆体 · Patrick Hand⇢Rounded
志莽行书 · Dancing Script⇢Cursive
站酷小薇 · Kalam⇢Elegant serif
简洁黑体 · Caveat⇢Sans serif
默认外观只影响新添加的食材，已有贴纸保持原样。⇢Appearance defaults apply only to new foods. Existing labels stay unchanged.
货币设置⇢Currency settings
默认显示货币⇢Display currency
搜索与 AI⇢Search and AI
搜索引擎⇢Search engine
必应⇢Bing
百度⇢Baidu
打开的 AI⇢AI service to open
豆包⇢Doubao
个人页面与隐私⇢Personal pages and privacy
显示健康管理页面⇢Show health page
每周报告播放轻柔提示音⇢Play a gentle sound for weekly reports
开启每日饮食奖励弹窗⇢Enable daily meal reward popup
奖励弹窗播放声音⇢Play reward sounds
点击加油角色播放声音⇢Play sound when tapping the cheering character
健康和营养记录仅保存在当前浏览器的个人区。隐藏页面不会删除数据，也不能防止同一浏览器的其他使用者查看。⇢Health and nutrition records are stored in this browser. Hiding a page does not delete or protect its data from other users of this browser.
导出个人备份⇢Export personal backup
导入个人备份⇢Import personal backup
营养数据库与 AI⇢Nutrition database and AI
USDA 服务状态尚未检查。⇢USDA service status has not been checked.
检查 USDA 服务⇢Check USDA service
使用本地服务时，在服务进程的 USDA_API_KEY 环境变量中配置密钥。纯静态网页需要另行部署同源接口。⇢Set USDA_API_KEY in the local server environment. Static hosting requires a separate same-origin API.
可选 AI 接口地址⇢Optional AI endpoint URL
保存接口设置⇢Save endpoint settings
默认使用离线估算。只有主动查询时才发送食材名称和份量。接口格式见项目说明。⇢Offline estimates are the default. Ingredient names and amounts are sent only when you request a query. See the project documentation for the API format.
声音与动画⇢Sound and animation
开启声音⇢Enable sound
音量⇢Volume
开启动画⇢Enable animation
开启评价特效⇢Enable food feedback effects
本地备份⇢Local backup
记录保存在当前浏览器里。换手机或清理浏览器前，请先导出。⇢Records are stored in this browser. Export a backup before changing devices or clearing browser data.
导出备份⇢Export backup
导入备份⇢Import backup
添加食材⇢Add food
编辑食材⇢Edit food
名称⇢Name
英文检索名称（可选）⇢English search name (optional)
营养分类⇢Nutrition category
食物评价⇢Food rating
健康⇢Healthy
零食⇢Snack
不评价⇢No rating
记录方式⇢Record by
数量⇢Quantity
满 / 一半 / 快没了⇢Full / Half / Running low
单位⇢Unit
个⇢pieces
盒⇢boxes
袋⇢bags
瓶⇢bottles
份⇢servings
斤⇢jin (500 g)
克⇢g
罐⇢cans
包⇢packs
桶⇢containers
把⇢bunches
根⇢stalks
片⇢slices
段⇢segments
块⇢pieces
勺⇢spoons
毫升⇢mL
剩余程度⇢Remaining level
满⇢Full
一半⇢Half
快没了⇢Running low
标为长期⇢Mark as long-term
记录价格⇢Record price
原价⇢Original price
币种⇢Currency
记录购买日期⇢Record purchase date
购买日期⇢Purchase date
放在哪里⇢Storage location
保质期与冷冻提醒⇢Expiry and freezer reminders
开启提醒⇢Enable reminder
食材类型⇢Storage type
新鲜食材⇢Fresh food
包装食品⇢Packaged food
药片⇢Medication
剩菜⇢Leftovers
剩肉⇢Leftover meat
剩米饭⇢Leftover rice
做好的日期⇢Date prepared
常温环境⇢Room-temperature storage
阴凉处⇢Cool, shaded place
其他环境（手动填日期）⇢Other conditions (enter date manually)
建议保存天数⇢Suggested storage days
恢复表内天数⇢Restore suggested days
修改后按食材名称和存放环境记住。⇢Changes are remembered by food name and storage location.
到期日期⇢Expiry date
冷冻类别⇢Freezer category
自动识别肉类 / 蔬菜⇢Detect meat / vegetables automatically
肉类⇢Meat
蔬菜⇢Vegetables
其他（长期）⇢Other (long-term)
放入冷冻日期⇢Date frozen
关闭这份食材的冷冻超时提醒⇢Disable the freezer reminder for this food
一键移到冷冻⇢Move to freezer
这份食材的外观⇢Food appearance
文字颜色⇢Text color
自定义颜色⇢Custom color
大小⇢Size
小⇢Small
适中⇢Medium
大⇢Large
粗细⇢Weight
正常⇢Normal
加粗⇢Bold
细体⇢Light
字体⇢Font
食材贴纸预览⇢Food Sticker Preview
取消⇢Cancel
保存⇢Save
添加外置柜子⇢Add pantry cabinet
柜子名称⇢Cabinet name
这份食材去了哪里？⇢What happened to this food?
吃完了⇢Eaten
扔掉了⇢Discarded
导入会替换当前冰箱记录。建议先导出当前备份。⇢Importing replaces current fridge records. Export a backup first.
确认替换⇢Confirm replacement
确认币种与汇率⇢Confirm currency and rates
原币种⇢Original currency
汇率参考日期⇢Rate reference date
可查询公开汇率，或手动填写每 1 单位原币可兑换的金额。⇢Look up public rates or enter the amount per unit of the original currency.
查询汇率⇢Look up rates
要赶紧吃啦⇢Foods to check
提醒仅供参考，请以食物实际状态为准。⇢Reminders are for reference. Check the actual condition of food.
知道啦⇢Got it
编辑花费⇢Edit expense
购买日期（可留空）⇢Purchase date (optional)
这里只修改花费明细，冰箱里的食材不变。⇢Only the expense record is changed. Fridge food stays unchanged.
删除花费明细？⇢Delete expense?
只删除花费明细，冰箱里的食材不变。⇢Delete only the expense record. Fridge food stays unchanged.
确认删除⇢Confirm deletion
木柜外观⇢Cabinet appearance
木纹颜色⇢Wood color
浅木⇢Light wood
胡桃木⇢Walnut
深灰木⇢Dark gray wood
蓝灰木⇢Blue gray wood
木纹样式⇢Wood grain
横纹⇢Horizontal
竖纹⇢Vertical
斜纹⇢Diagonal
拼木⇢Planks
木纹预览⇢Wood preview
保存外观⇢Save appearance
编辑食谱⇢Edit recipe
整段粘贴食谱⇢Paste a recipe
识别并填入下方⇢Parse into fields
标题⇢Title
材料及用量（每行一样，可直接修改）⇢Ingredients and amounts (one per line, editable)
材料英文名称与营养分类（可选调整）⇢English ingredient names and nutrition categories (optional)
合并相邻行⇢Merge adjacent lines
在光标处拆分⇢Split at cursor
删除当前行⇢Delete current line
移到步骤⇢Move to steps
步骤（每行一步）⇢Steps (one per line)
★重点⇢★ Highlight
移到材料⇢Move to ingredients
先点进对应行，再使用按钮。⇢Place the cursor in a line before using these buttons.
备注和安全提示⇢Notes and food safety
正文颜色⇢Body text color
正文字体⇢Body font
文楷⇢Regular script
手写⇢Handwritten
圆体⇢Rounded
行书⇢Cursive
小薇⇢Elegant serif
黑体⇢Sans serif
保存食谱⇢Save recipe
删除食谱？⇢Delete recipe?
手动复制提问⇢Copy the prompt manually
打开 AI⇢Open AI
关闭⇢Close
记录今天吃了⇢Log food eaten
餐次⇢Meal
早⇢Breakfast
中⇢Lunch
晚⇢Dinner
加餐⇢Snack
菜名⇢Dish name
食谱（可选）⇢Recipe (optional)
吃了几份⇢Servings eaten
填写实际吃下的食材克数。食谱带入的是整份配方，请按实际用量修改。⇢Enter the grams actually eaten. A selected recipe starts with the whole recipe; adjust to the amount eaten.
手动修改总热量⇢Edit total calories
总热量估计值（kcal）⇢Estimated total calories (kcal)
每份估计值（kcal）⇢Estimated calories per serving (kcal)
检查并确认⇢Review and confirm
确认用餐记录⇢Confirm meal record
确认后才会扣减以上冰箱食材。⇢Fridge items are deducted only after confirmation.
返回修改⇢Go back
确认记录并扣减⇢Confirm and deduct
菜谱营养估算⇢Recipe nutrition estimate
重量和营养数据均可修改。离线规则提供粗略估算，模糊份量置信度较低。⇢Weights and nutrition values can be edited. Offline estimates are approximate, especially for vague portions.
整道菜预计份数⇢Estimated servings for the whole dish
将此份数记为我的默认份数⇢Remember this as my default serving count
本地估算⇢Estimate offline
查询 USDA⇢Search USDA
调用已配置 AI⇢Use configured AI
保存营养数据⇢Save nutrition data
用餐日期⇢Meal date
选择食谱⇢Select recipe
食物名称⇢Food name
摄入方式⇢Amount method
按份数⇢By servings
按整道菜比例⇢By percentage of dish
手动记录⇢Manual entry
修改本餐实际营养估计值⇢Edit this meal's nutrition estimates
食物营养分类⇢Food nutrition category
实际吃下的重量 g（可选）⇢Amount eaten in grams (optional)
为所选食谱估算营养⇢Estimate selected recipe
确认使用的冰箱食材⇢Review fridge ingredients used
检查记录⇢Review record
确认本餐⇢Confirm meal
上周营养报告⇢Last week's nutrition report
播放轻柔提示音⇢Play gentle sound
昨天的饮食记录完成啦！⇢Yesterday's food log is complete!
继续保持自己的节奏，规律记录很棒哦。⇢Keep your own rhythm. Regular logging is a great habit.
开心收下⇢Thanks!
水果⇢Fruit
蛋白质⇢Protein
谷物及淀粉类⇢Grains and starches
乳制品⇢Dairy
油脂⇢Fats and oils
调味料⇢Seasonings
其他⇢Other
未分类⇢Uncategorized
热量 kcal⇢Calories (kcal)
蛋白质 g⇢Protein (g)
碳水 g⇢Carbohydrates (g)
脂肪 g⇢Fat (g)
蔬菜 g⇢Vegetables (g)
水果 g⇢Fruit (g)
未记录⇢Not logged
过轻⇢Underweight
超重⇢Overweight
肥胖⇢Obesity
臀桥⇢Glute bridge
平板支撑⇢Plank
跪姿俯卧撑⇢Kneeling push-up
深蹲⇢Squat
仰卧屈膝，脚踩地，缓慢抬起臀部再放下。⇢Lie on your back with knees bent and feet flat. Slowly lift and lower your hips.
前臂撑地，身体保持舒适直线，正常呼吸。⇢Rest on your forearms, keep a comfortable straight line and breathe normally.
双膝着垫，双手撑地，缓慢屈肘再推起。⇢Kneel on the mat with hands down. Slowly bend your elbows and push back up.
双脚自然分开，臀部向后坐，再缓缓站起。⇢Stand with feet comfortably apart, sit your hips back and slowly stand up.
点击播放加油角色的泡泡声⇢Play the cheering character's bubble sound
提醒已关闭。⇢Reminder disabled.
已过期 · 不要再吃⇢Expired · Do not take
已过期 · 建议扔掉⇢Expired · Discard recommended
已过期⇢Expired
药片快到期⇢Medication expires soon
快过期⇢Expiring soon
建议扔掉⇢Discard recommended
不要再吃⇢Do not take
检查一下⇢Check condition
已保存在此浏览器。⇢Saved in this browser.
保存失败，请先导出备份。⇢Save failed. Export a backup first.
无法读取已有记录，请检查备份。⇢Could not read existing records. Check your backup.
最后一层还有食材，请先移走再减少层数。⇢Move food off the last shelf before removing it.
还没有食材⇢No food here yet
外置储物柜⇢Pantry cabinets
外观⇢Appearance
改名⇢Rename
外置柜改名⇢Rename cabinet
冷藏⇢Refrigerated
冷冻⇢Frozen
外置柜⇢Cabinet
垃圾桶（选择去向）⇢Bin (choose outcome)
自定义⇢Custom
请选择原币种⇢Select original currency
查看 / 补填汇率⇢View / enter rates
确认原币种⇢Confirm currency
编辑⇢Edit
删除⇢Delete
已移除⇢Removed
这个月还没有价格记录。⇢No prices recorded for this month.
日期不详⇢Date unknown
价格仅供参考，不计入任何月份。⇢For reference only. Not included in monthly totals.
查询失败，请手动填写。⇢Lookup failed. Enter the rate manually.
汇率必须大于零。⇢The exchange rate must be greater than zero.
请先选择币种和日期。⇢Select a currency and date first.
正在查询……⇢Looking up…
上网搜⇢Search web
问 AI⇢Ask AI
不选食谱⇢No recipe
食材名称⇢Ingredient name
实际吃下（克）⇢Amount eaten (g)
从冰箱扣减⇢Deduct from fridge
不扣减⇢Do not deduct
移除⇢Remove
本次不扣减冰箱食材。⇢No fridge items will be deducted.
待填写⇢Not entered
估算营养⇢Estimate nutrition
查看 / 修改营养⇢View / edit nutrition
估计重量 g⇢Estimated weight (g)
每100g 千卡⇢Calories per 100 g
每100g 蛋白质 g⇢Protein per 100 g (g)
每100g 碳水 g⇢Carbohydrates per 100 g (g)
每100g 脂肪 g⇢Fat per 100 g (g)
查此项 USDA⇢Search USDA for this item
本地近似值⇢Local estimate
明确重量⇢Exact weight
常见份量估算⇢Estimated typical portion
按 1 克/毫升粗估⇢Estimated at 1 g per mL
高⇢High
中⇢Lunch
低⇢Low
暂按0计算，尚未匹配数据⇢Temporarily counted as zero; no data matched
手动填写⇢Entered manually
AI 估算⇢AI estimate
材料已修改，请重新估算。⇢Ingredients changed. Estimate again.
尚未估算营养。⇢Nutrition has not been estimated.
部分食材尚未匹配或分类，合计可能偏低。⇢Some ingredients lack data or categories. Totals may be low.
本地估算，重量及营养值可编辑。⇢Local estimates. Weights and nutrient values can be edited.
数据不完整，请检查已填写的数值。⇢Data is incomplete. Check the entered values.
请使用本地服务打开网页，纯文件模式无法查询 USDA。⇢USDA lookup requires the local server. It is unavailable in file mode.
请求失败，请检查本地服务和网络。⇢Request failed. Check the local service and network.
未找到 USDA 服务，请使用本地服务或部署同源接口。⇢USDA service not found. Use the local server or deploy a same-origin API.
缺少 USDA API Key，请在服务端设置 USDA_API_KEY 后重启服务。⇢USDA API key missing. Set USDA_API_KEY on the server and restart it.
正在检查 USDA 服务……⇢Checking USDA service…
USDA 服务已配置，查询时将连接数据库。⇢USDA service is configured. Searches will connect to the database.
未配置 USDA_API_KEY，请在服务端配置后重启。⇢USDA_API_KEY is not configured. Set it on the server and restart.
没有搜索结果，请修改英文检索名称。⇢No results found. Try a different English search name.
选择匹配的数据库条目⇢Choose a matching food
正在获取完整营养详情……⇢Fetching full nutrition details…
详情缺少营养数据，已保留原值。⇢Nutrition details are missing. Original values were kept.
此食材有手动填写的营养值。是否覆盖这些值？取消将保留手动值。⇢This food has manually entered values. Replace them? Cancel keeps them.
已更新可用数据，缺项暂按0。⇢Available values updated; missing values are temporarily zero.
已获取营养详情，请检查重量。⇢Nutrition details received. Check the weight.
原值已保留。⇢Original values were kept.
正在搜索各项食材，请选择匹配条目。⇢Searching ingredients. Choose a matching result for each.
搜索已结束，请查看每项结果或错误提示。⇢Search finished. Review each result or error.
尚未配置 AI 接口。可在设置中查看配置说明，当前使用本地规则。⇢No AI endpoint is configured. See Settings for details. Local rules remain available.
正在向已配置的 AI 接口发送食材和份量……⇢Sending ingredients and amounts to the configured AI endpoint…
AI 返回的是估算值，请逐项检查。⇢AI values are estimates. Review each item.
AI 接口调用失败或格式不符，现有数据未改变。⇢AI request failed or returned an unexpected format. Existing data was kept.
已重新使用本地规则估算。⇢Local estimates recalculated.
资料不足，暂不估算维持热量。⇢Not enough information to estimate maintenance calories.
还没有体重记录。⇢No weight entries yet.
每周平均体重折线图⇢Weekly average weight chart
BMI 仅为成人筛查参考，不代表体脂率。⇢BMI is an adult screening reference and does not measure body fat.
填写成人年龄（20 岁及以上）和体重后显示 BMI。⇢Enter age (20 or older) and weight to show BMI.
加油，按自己的节奏来 ♡⇢Keep going at your own pace ♡
最近一周暂无此项记录。⇢No entries for this metric in the last week.
虚线为目标参考。无记录日期留空。* 表示部分数据未匹配或不完整。⇢The dashed line is the goal. Dates without records are blank. * indicates incomplete data.
初始建议参考成人维持热量估算，可自行修改。⇢Initial suggestions use estimated adult maintenance calories. You can edit them.
热量参考您设置的目标，其他目标按比例估算，可自行修改。⇢Other goals are estimated from your calorie goal. You can edit them.
资料不足，使用一般成人参考示例，可自行修改；不适用于未成年人。⇢Using general adult examples because information is incomplete. Edit as needed. Not intended for children.
已保存的目标优先。⇢Saved goals take priority.
每天独立记录，无需为前一天的摄入挨饿补偿。⇢Each day stands on its own. There is no need to restrict food to make up for yesterday.
本次不关联库存。⇢No inventory linked for this meal.
本次不扣减库存。⇢No inventory will be deducted.
只显示同名库存。选择后核对数量，确认记录时才扣减。⇢Only matching food names are shown. Check amounts before confirming the deduction.
整道菜百分比（0–100）⇢Percentage of whole dish (0–100)
手动记录其他食物⇢Log another food manually
此食谱尚无当前营养数据，请先估算或手动记录。⇢This recipe has no current nutrition data. Estimate it or log manually.
请填写摄入量或手动营养数据。⇢Enter the amount eaten or nutrition values manually.
本餐已保存。⇢Meal saved.
体重已记录。⇢Weight recorded.
运动记录已保存。⇢Activity saved.
个人资料已保存在当前浏览器。⇢Profile saved in this browser.
个人备份已导入。⇢Personal backup imported.
今天还没有用餐记录。⇢No meals logged today.
食音不可用⇢Sound unavailable
音效不可用⇢Sound unavailable
偶尔吃也可以啦⇢An occasional treat is fine
✨ 小烟花！⇢✨ Little fireworks!
`.trim().split("\n").map(line=>{const i=line.indexOf("⇢");return [line.slice(0,i),line.slice(i+1)];}));

const moreUi=`
英语⇢English
例如 All-purpose flour⇢e.g. All-purpose flour
未配置时使用本地规则⇢Local rules are used when not configured
减少一层⇢Remove a shelf
增加一层⇢Add a shelf
自定义背景色⇢Custom background color
恢复表内天数⇢Restore suggested days
提醒已关闭。⇢Reminder disabled.
冷冻肉类和蔬菜满 21 天提示；其他默认长期。可手填到期日。⇢Frozen meat and vegetables are flagged after 21 days. Other items are long-term by default. You can enter an expiry date.
按做好的日期计算，剩菜 2 天、剩肉 3 天、剩米饭 1 天。⇢Calculated from preparation date: leftovers 2 days, meat 3 days, rice 1 day.
请按包装填写日期，也可以留空。⇢Enter the date on the package, or leave it blank.
常温阴凉处⇢Cool, shaded room-temperature storage
冷藏剩肉到期日须在做好的当天至第 4 天之间。⇢The refrigerated leftover meat expiry must be within four days of preparation.
原价已保存，请在花费区确认汇率参考日期。⇢Original price saved. Confirm the rate date in Spending.
无法导入，请选择本应用导出的有效 JSON 备份。⇢Import failed. Choose a valid backup exported by this app.
已过期，建议扔掉。⇢Expired. Discard recommended.
保存天数粗略建议，手填日期优先。⇢Storage days are approximate. Manually entered dates take priority.
没有可用的保存建议或购买日期，请手动填写，也可以留空。⇢No storage estimate or purchase date is available. Enter a date or leave it blank.
汇率服务暂不可用⇢Exchange rate service unavailable
汇率格式不正确⇢Invalid exchange rate format
汇率不完整⇢Incomplete exchange rates
汇率已固定保存。⇢Exchange rate saved.
未能取得汇率。原价已保存，请在花费区手动补填汇率。⇢Rate lookup failed. The original price is saved; enter a rate in Spending.
没有相邻行可以合并。⇢No adjacent line to merge.
请先点进要移动的文字行。⇢Place the cursor in the line to move.
请先点进有文字的步骤行。⇢Place the cursor in a nonempty step.
请把光标放在要拆分的文字中间。⇢Place the cursor where you want to split the line.
请先粘贴食谱。⇢Paste a recipe first.
请检查并修改识别结果，再保存。⇢Review and edit the parsed recipe before saving.
材料行已更新。⇢Ingredient line updated.
当前步骤的重点标记已切换。⇢Step highlight toggled.
已移到步骤。⇢Moved to steps.
已移到材料。⇢Moved to ingredients.
提问已复制，粘贴到 AI 对话框即可。⇢Prompt copied. Paste it into the AI chat.
请填写每项扣减数量。⇢Enter each deduction amount.
扣减数量超过现有数量，请调整。⇢Deduction exceeds available stock.
请填写总热量估计值。⇢Enter the estimated total calories.
请补齐每项克数和热量，或手动填写总热量。⇢Enter weights and calories, or enter total calories manually.
请填写菜名、份数和热量估计值。⇢Enter a dish name, servings and estimated calories.
冰箱数量已变化，请重新检查。⇢Fridge quantities changed. Review them again.
请填写名称、有效摄入量和热量；其余未知项可留空。⇢Enter a name, valid amount and calories. Other unknown values can be left blank.
请填写所选库存的扣减数量。⇢Enter the amount to deduct from the selected stock.
扣减数量超过库存，请修改。⇢The deduction exceeds stock. Please adjust it.
库存已变化，请重新核对。⇢Inventory changed. Please review it again.
每日目标已保存，不跨日扣减。⇢Daily goals saved. Excess is not carried into the next day.
这一天已有体重记录，更新为本次填写的数值吗？⇢A weight is already logged for this date. Replace it?
请选择完成的动作，并填写实际次数或秒数。⇢Select completed exercises and enter actual repetitions or seconds.
请先选择食谱。⇢Select a recipe first.
AI 地址须为 HTTPS 或本机 HTTP，且不能包含账号密码。⇢Use HTTPS or local HTTP for the AI URL, without credentials.
AI 接口设置仅在本次打开期间有效。⇢AI endpoint settings apply to this session only.
导入将替换当前个人营养和健康记录。继续吗？⇢Importing replaces personal nutrition and health records. Continue?
无法导入，请选择有效的个人备份。⇢Import failed. Choose a valid personal backup.
个人记录保存失败，请导出备份。⇢Could not save personal records. Export a backup.
本周完成⇢Sessions this week
自设目标⇢Your goal
今日⇢Today
本周⇢This week
上周⇢Last week
当周⇢Week of
建议⇢Suggested
可按舒适程度调整。⇢Adjust to comfort.
实际⇢Actual
分钟⇢minutes
秒⇢seconds
次⇢reps
冷藏⇢Refrigerated
冷冻⇢Frozen
层⇢shelves
常备⇢Always stocked
长期⇢Long-term
原价⇢Original price
已移除⇢Removed
手动⇢Manual
报价⇢Rate date
汇率参考⇢Rate reference
置信度⇢Confidence
预计份数⇢Estimated servings
未填写⇢Not set
每份约⇢Per serving approx.
整道菜约⇢Whole dish approx.
蛋白质⇢Protein
碳水⇢Carbohydrates
脂肪⇢Fat
每份⇢Per serving
估计值⇢Estimate
数据需核对⇢Review data
使用库存⇢Use stock
英文检索名称 ·⇢English search name ·
可留空⇢Optional
材料翻译、备注与营养分类（可选调整）⇢Ingredient translations, notes and categories (optional)
食材备注（可选）⇢Ingredient note (optional)
备注翻译（可修改）⇢Note translation (editable)
原文已变化，请检查手动翻译。⇢The original text changed. Please review your translation.
暂无对应翻译⇢Translation unavailable
部分内容暂无对应翻译，暂显示原文。可在编辑中补充。⇢Some translations are unavailable. Original text is shown until you add them in Edit.
罐⇢cans
包⇢packs
桶⇢containers
把⇢bunches
扣减⇢Deduct
使用本地服务打开网页，纯文件模式无法查询 USDA。⇢USDA requires the local server, not file mode.
`;
for(const line of moreUi.trim().split("\n")){const i=line.indexOf("⇢");uiDictionary.set(line.slice(0,i),line.slice(i+1));}
for(const line of `
文楷⇢WenKai
手写书法⇢Handwritten calligraphy
卡通圆体⇢Rounded
志莽行书⇢Zhi Mang Xing
站酷小薇⇢ZCOOL XiaoWei
USDA 请求次数已达上限，请稍后重试。⇢USDA rate limit reached. Please try again later.
USDA 拒绝请求，请检查服务端 API Key。⇢USDA rejected the request. Check the server API key.
服务端无法连接 USDA，请检查网络后重试。⇢The server could not reach USDA. Check the network and try again.
暂时没有需要提醒的食材。⇢No foods need attention right now.
材料⇢Ingredients
步骤⇢Steps
营养估算⇢Nutrition estimate
请补齐每项重量和营养数据，份数须大于零。⇢Complete the weights and nutrition values, and enter a serving count greater than zero.
部分餐次的数据不完整或按现有食谱重新分类，合计可能偏低。⇢Some meals have incomplete data or were reclassified using the current recipe. Totals may be low.
消耗热量按动作强度粗估，假设各动作均分时长，仅供参考，不用于评价运动。⇢Energy is roughly estimated from activity intensity, assuming equal time per exercise. It is for reference only.
扣减数量（所选库存单位）⇢Amount to deduct (in selected stock units)
外观偏好未能保存。⇢Appearance preferences could not be saved.
简洁黑体⇢Sans serif
手写⇢Handwritten
圆体⇢Rounded
行书⇢Running script
小薇⇢XiaoWei
黑体⇢Sans serif
红⇢Red
橙⇢Orange
黄⇢Yellow
绿⇢Green
青⇢Teal
蓝⇢Blue
紫⇢Purple
粉⇢Pink
薄荷绿⇢Mint
深绿⇢Dark green
棕⇢Brown
黑⇢Black
个⇢pieces
盒⇢boxes
袋⇢bags
瓶⇢bottles
克⇢g
斤⇢jin
点垃圾桶⇢Tap the bin
点小女孩⇢Tap the girl
冰箱外⇢Outside the fridge
美元⇢US dollar
人民币⇢Chinese yuan
英镑⇢British pound
马币⇢Malaysian ringgit
冰箱页⇢Fridge page
❄ 冷冻⇢❄ Frozen
❄ 冷藏⇢❄ Refrigerated
份⇢servings
格式不正确⇢Invalid format
柜子格式不正确⇢Invalid cabinet format
缺少冰箱层⇢Fridge shelves are missing
食材格式不正确⇢Invalid food format
食谱格式不正确⇢Invalid recipe format
用餐记录格式不正确⇢Invalid meal record format
个人备份格式不正确⇢Invalid personal backup format
个人记录格式不正确⇢Invalid personal record format
花费页⇢Spending page
吃什么页⇢Recipes page
食谱标签⇢Recipe tabs
设置页⇢Settings page
页面导航⇢Page navigation
粘贴标题、材料和步骤⇢Paste the title, ingredients and steps
这个月还没有价格记录。⇢No prices recorded for this month.
含已移除记录⇢Includes removed entries
已更新可用数据，缺项保留原值，请核对。⇢Available values updated. Missing values were kept. Please review.
`.trim().split("\n")){const i=line.indexOf("⇢");uiDictionary.set(line.slice(0,i),line.slice(i+1));}
const LANGUAGE_KEY="little-fridge-language-v1";
let uiLanguage="zh-CN";
try{if(localStorage.getItem(LANGUAGE_KEY)==="en")uiLanguage="en";}catch{}
function uiDate(date,short=false){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return date;
  if(uiLanguage!=="en")return short?date.slice(5):date;
  const d=new Date(date+"T12:00:00Z");if(!Number.isFinite(d.getTime()))return date;
  return new Intl.DateTimeFormat("en-US",short?{month:"short",day:"numeric",timeZone:"UTC"}:{year:"numeric",month:"short",day:"numeric",timeZone:"UTC"}).format(d);
}
function translateUi(text,language=uiLanguage){
  if(language!=="en"||typeof text!=="string")return text;
  const trimmed=text.trim();if(!trimmed)return text;
  const exact=uiDictionary.get(trimmed);
  let result=exact;
  if(result===undefined){
    // 只处理界面生成的固定句式，用户文本由忽略标记保护。
    const patterns=[
      [/^整道菜约 ([\d.]+) kcal(（数据不完整）)?$/,m=>"Whole dish: approx. "+m[1]+" kcal"+(m[2]?" (incomplete data)":"")],
      [/^预计份数 (.+)$/,m=>"Estimated servings: "+translateUi(m[1],"en")],
      [/^每份约 ([\d.]+) kcal$/,m=>"Per serving: approx. "+m[1]+" kcal"],
      [/^每份 ([\d.]+) kcal$/,m=>"Per serving: "+m[1]+" kcal"],
      [/^(蛋白质|碳水|脂肪) ([\d.]+)g$/,m=>({蛋白质:"Protein",碳水:"Carbohydrates",脂肪:"Fat"}[m[1]])+" "+m[2]+"g"],
      [/^置信度\s*(高|中|低)$/,m=>({高:"High confidence",中:"Medium confidence",低:"Low confidence"}[m[1]])],
      [/^(.+)（币种待确认）$/,m=>m[1]+" (currency unconfirmed)"],
      [/^(.+)（约 (.+)）$/,m=>m[1]+" (approx. "+m[2]+")"],
      [/^汇率参考 (\d{4}-\d{2}-\d{2})$/,m=>"Rate reference "+uiDate(m[1])],
      [/^报价 (.+)$/,m=>"Rate date "+m[1]],
      [/^今日摄入热量 ([\d.]+) kcal . 每日热量目标 ([\d.]+) kcal$/,m=>"Calories consumed today: "+m[1]+" kcal / Daily calorie goal: "+m[2]+" kcal"],
      [/^要赶紧吃 \((\d+)\)$/,m=>"Check soon ("+m[1]+")"],
      [/^(\d+) 层$/,m=>m[1]+" shelves"],
      [/^第\s*(\d+)\s*层$/,m=>"Shelf "+m[1]],
      [/^(热量 kcal|蛋白质 g|碳水 g|脂肪 g|蔬菜 g|水果 g) · 今日 ([\d.]+) \/ 自设目标 ([\d.]+)$/,m=>uiDictionary.get(m[1])+" · Today "+m[2]+" / Your goal "+m[3]],
      [/^最近七天 (.+) 记录$/,m=>"Last 7 days: "+(uiDictionary.get(m[1])||m[1])],
      [/^有 (\d+) 份食材需要留意，可以在冰箱顶部查看。$/,m=>m[1]+" foods need attention. See the top of the fridge."],
      [/^本周完成 (\d+) 次，共 (.+) 分钟(?: · 目标 (\d+) 次)?$/,m=>m[1]+" sessions this week, "+m[2]+" minutes"+(m[3]?", goal "+m[3]:"")],
      [/^本周 (\d{4}-\d{2}-\d{2}) 起$/,m=>"This week from "+uiDate(m[1])],
      [/^上周 (\d{4}-\d{2}-\d{2}) 至 (\d{4}-\d{2}-\d{2})$/,m=>"Last week: "+uiDate(m[1])+" – "+uiDate(m[2])],
      [/^(\d{4}) 年 (\d+) 月( · 本月)?$/,m=>new Intl.DateTimeFormat("en-US",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(Date.UTC(+m[1],+m[2]-1,1)))+(m[3]?" · This month":"")],
      [/^BMI ([\d.]+) · (过轻|正常|超重|肥胖)$/,m=>"BMI "+m[1]+" · "+(uiDictionary.get(m[2])||m[2])],
      [/^每日维持热量约 (.+) kcal（估计值，可自行设置目标）。$/,m=>"Estimated maintenance: "+m[1]+" kcal/day. You can set your own goal."],
      [/^冷冻已满 (\d+) 天 · 快吃我$/,m=>"Frozen for "+m[1]+" days · Use soon"],
      [/^检查一下 · (.+)$/,m=>"Check condition · "+m[1]],
      [/^正在查询 (.+) 的参考汇率。$/,m=>"Looking up reference rates for "+m[1]+"."],
      [/^正在搜索 USDA · (.+)$/,m=>"Searching USDA · "+m[1]],
      [/^缺少 USDA API Key，请在服务端设置 USDA_API_KEY 后重启服务。$/,()=>"USDA API key missing. Set USDA_API_KEY on the server and restart it."],
      [/^USDA 返回错误 HTTP (\d+)，请检查服务端配置。$/,m=>"USDA returned HTTP "+m[1]+". Check the server configuration."],
      [/^USDA 请求失败：(.+)$/,m=>"USDA request failed: "+m[1]],
      [/^(.+) 原值已保留。$/,m=>translateUi(m[1],"en")+" Original values were kept."],
      [/^建议 (\d+)(次|秒)，可按舒适程度调整。$/,m=>"Suggested: "+m[1]+" "+(m[2]==="次"?"reps":"seconds")+". Adjust to comfort."],
      [/^(\d+) 年 (\d+) 月$/,m=>new Intl.DateTimeFormat("en-US",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(Date.UTC(+m[1],+m[2]-1,1)))],
      [/^正在搜索 USDA · (.+)$/,m=>"Searching USDA · "+m[1]],
      [/^· 置信度\s*(高|中|低)$/,m=>"· "+({高:"High confidence",中:"Medium confidence",低:"Low confidence"}[m[1]])],
      [/^· ([\d.]+) kcal（估计值）( · 数据需核对)?$/,m=>"· "+m[1]+" kcal (estimate)"+(m[2]?" · Review data":"")],
      [/^([\d.]+) (个|盒|袋|瓶|克|斤|份|罐|包|桶|把)( · 常备| · 长期)?$/,m=>{
        const singular={个:"piece",盒:"box",袋:"bag",瓶:"bottle",份:"serving",罐:"can",包:"pack",桶:"container",把:"bunch"};
        return m[1]+" "+(Number(m[1])===1&&singular[m[2]]?singular[m[2]]:(uiDictionary.get(m[2])||m[2]))+(m[3]?" · "+translateUi(m[3].slice(3),"en"):"");
      }],
      [/^· 原价 (.+)$/,m=>"· Original price "+m[1].replace("。按购买日期查询。",". Rate uses purchase date.").replace("。日期不详，不计入月份。汇率参考日期仅用于换算。",". Undated, excluded from months. Rate date is for conversion only.")],
      [/^· 扣减 (.+)$/,m=>"· Deduct "+m[1]],
      [/^· 约 (.+) kcal。请核对实际消耗。$/,m=>"· About "+m[1]+" kcal. Review actual amounts."],
      [/^(美元|人民币|英镑|马币) (USD|CNY|GBP|MYR)$/,m=>uiDictionary.get(m[1])+" "+m[2]],
      [/^· (.+) kcal（估计值） · 每份 (.+) kcal$/,m=>"· "+m[1]+" kcal (estimate) · "+m[2]+" kcal per serving"],
      [/^本月合计 (.+) · 含已移除记录$/,m=>"This month: "+m[1]+" · Includes removed entries"],
      [/^(\d{4}-\d{2}) 合计 (.+) · 含已移除记录$/,m=>m[1]+" total: "+m[2]+" · Includes removed entries"],
      [/^本月合计 (.+)（另有 (\d+) 笔待确认或缺汇率，未计入） · 含已移除记录$/,m=>"This month: "+m[1]+" · "+m[2]+" excluded pending currency or rate confirmation · Includes removed entries"],
      [/^([早中晚]|加餐) ·$/,m=>(uiDictionary.get(m[1])||m[1])+" ·"],
      [/^实际 (.+)$/,m=>"Actual "+(uiDictionary.get(m[1])||m[1])],
      [/^([早中晚]|加餐) · (.+) · ([\d.]+) kcal（估计值）( · 数据需核对)?$/,m=>(uiDictionary.get(m[1])||m[1])+" · "+m[2]+" · "+m[3]+" kcal (estimate)"+(m[4]?" · Review data":"")],
      [/^本餐约 (.+) kcal（估计值）$/,m=>"Meal estimate: "+m[1]+" kcal"],
      [/^(.+) · 约 (.+) kcal。请核对实际消耗。$/,m=>m[1]+" · About "+m[2]+" kcal. Review actual amounts."],
      [/^(\d{4}-\d{2}-\d{2}) 当周 · (.+) kg$/,m=>"Week of "+uiDate(m[1])+" · "+m[2]+" kg"],
      [/^(\d+) 笔待确认或缺汇率，未计入$/,m=>m[1]+" entries need currency or rate confirmation and are excluded"]
    ];
    for(const [re,fn] of patterns){const m=trimmed.match(re);if(m){result=fn(m);break;}}
  }
  if(result===undefined){
    // 分隔符连接的固定界面标签，例如营养汇总与来源标记。
    const sentences=trimmed.split(/(?<=。)(\s+)/);
    const parts=trimmed.split(/( · |，|、)/);
    if(sentences.length>1)result=sentences.map(p=>translateUi(p,"en")).join("");
    else if(parts.length>1)result=parts.map(p=>p==="，"||p==="、"?", ":p===" · "?p:translateUi(p,"en")).join("");
    else {
      const sentences=trimmed.split(/(?<=。)(\s+)/);
      result=sentences.length>1?sentences.map(p=>uiDictionary.get(p)||p).join(""):trimmed;
    }
  }
  return text.replace(trimmed,result);
}
const translatedNodes=new WeakMap(),translatedAttrs=new WeakMap();
function ignoredUiElement(elm){return elm?.hasAttribute?.("data-i18n-ignore")||["SCRIPT","STYLE","TEXTAREA","INPUT"].includes(elm?.tagName)||["discard-name","expense-delete-text","recipe-delete-name"].includes(elm?.id);}
function translateUiTree(node){
  if(!node)return;
  if(node.nodeType===3){
    if(ignoredUiElement(node.parentElement))return;
    const current=node.nodeValue,old=translatedNodes.get(node),original=old&&current===old.last?old.original:current;
    const last=translateUi(original);translatedNodes.set(node,{original,last});if(current!==last)node.nodeValue=last;return;
  }
  if(node.nodeType!==1&&node.nodeType!==9)return;
  if(node.nodeType===1){
    if(node.hasAttribute("data-i18n-ignore")||["SCRIPT","STYLE"].includes(node.tagName))return;
    if(node.tagName==="OPTION"&&!node.hasAttribute("value"))node.value=node.textContent.trim();
    let attrs=translatedAttrs.get(node);if(!attrs){attrs=new Map();translatedAttrs.set(node,attrs);}
    for(const key of ["placeholder","title","aria-label"]){
      const current=node.getAttribute(key);if(current===null)continue;
      const old=attrs.get(key),original=old&&current===old.last?old.original:current,last=translateUi(original);
      attrs.set(key,{original,last});if(current!==last)node.setAttribute(key,last);
    }
    if(["INPUT","TEXTAREA"].includes(node.tagName))return;
  }
  for(const child of [...(node.childNodes||[])])translateUiTree(child);
}
function setUiLanguage(lang){
  uiLanguage=lang==="en"?"en":"zh-CN";
  try{localStorage.setItem(LANGUAGE_KEY,uiLanguage);}catch{}
  if(typeof document==="undefined")return;
  document.documentElement.lang=uiLanguage;
  const select=$("language-select");if(select)select.value=uiLanguage;
  if(document.documentElement.childNodes)translateUiTree(document.documentElement);
  if(typeof refreshFoodSuggestions==="function")refreshFoodSuggestions();
  if(typeof refreshNutrientDisplayNames==="function")refreshNutrientDisplayNames();
  if(typeof render==="function")render();
}
function setupLanguage(){
  if(!document.documentElement?.childNodes)return;
  $("language-select").value=uiLanguage;$("language-select").onchange=()=>setUiLanguage($("language-select").value);
  document.documentElement.lang=uiLanguage;translateUiTree(document.documentElement);
  if(typeof MutationObserver==="undefined")return;
  const observer=new MutationObserver(records=>{
    for(const r of records){
      if(r.type==="childList"){for(const n of r.addedNodes)translateUiTree(n);}
      else translateUiTree(r.target);
    }
  });
  observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["placeholder","title","aria-label"]});
}
function uiConfirm(text){return confirm(translateUi(text));}

for(const line of `
英语⇢English
例如 All-purpose flour⇢e.g. All-purpose flour
未配置时使用本地规则⇢Local rules are used when not configured
减少一层⇢Remove a shelf
增加一层⇢Add a shelf
自定义当前主题背景色⇢Custom background color for this theme
提醒已关闭。⇢Reminder disabled.
冷冻肉类和蔬菜满 21 天提示；其他默认长期。可手填到期日。⇢Frozen meat and vegetables are flagged after 21 days. Other items are long-term by default. You can enter an expiry date.
按做好的日期计算，剩菜 2 天、剩肉 3 天、剩米饭 1 天。⇢Calculated from preparation date: leftovers 2 days, meat 3 days, rice 1 day.
请按包装填写日期，也可以留空。⇢Enter the date on the package, or leave it blank.
常温阴凉处⇢Cool, shaded room-temperature storage
冷藏剩肉到期日须在做好的当天至第 4 天之间。⇢The refrigerated leftover meat expiry must be within four days of preparation.
原价已保存，请在花费区确认汇率参考日期。⇢Original price saved. Confirm the rate date in Spending.
无法导入，请选择本应用导出的有效 JSON 备份。⇢Import failed. Choose a valid backup exported by this app.
已过期，建议扔掉。⇢Expired. Discard recommended.
保存天数粗略建议，手填日期优先。⇢Storage days are approximate. Manually entered dates take priority.
没有可用的保存建议或购买日期，请手动填写，也可以留空。⇢No storage estimate or purchase date is available. Enter a date or leave it blank.
汇率服务暂不可用⇢Exchange rate service unavailable
汇率格式不正确⇢Invalid exchange rate format
汇率不完整⇢Incomplete exchange rates
汇率已固定保存。⇢Exchange rate saved.
未能取得汇率。原价已保存，请在花费区手动补填汇率。⇢Rate lookup failed. The original price is saved; enter a rate in Spending.
没有相邻行可以合并。⇢No adjacent line to merge.
请先点进要移动的文字行。⇢Place the cursor in the line to move.
请先点进有文字的步骤行。⇢Place the cursor in a nonempty step.
请把光标放在要拆分的文字中间。⇢Place the cursor where you want to split the line.
请先粘贴食谱。⇢Paste a recipe first.
请检查并修改识别结果，再保存。⇢Review and edit the parsed recipe before saving.
材料行已更新。⇢Ingredient line updated.
当前步骤的重点标记已切换。⇢Step highlight toggled.
已移到步骤。⇢Moved to steps.
已移到材料。⇢Moved to ingredients.
提问已复制，粘贴到 AI 对话框即可。⇢Prompt copied. Paste it into the AI chat.
请填写每项扣减数量。⇢Enter each deduction amount.
扣减数量超过现有数量，请调整。⇢Deduction exceeds available stock.
请填写总热量估计值。⇢Enter the estimated total calories.
请补齐每项克数和热量，或手动填写总热量。⇢Enter weights and calories, or enter total calories manually.
请填写菜名、份数和热量估计值。⇢Enter a dish name, servings and estimated calories.
冰箱数量已变化，请重新检查。⇢Fridge quantities changed. Review them again.
请填写名称、有效摄入量和热量；其余未知项可留空。⇢Enter a name, valid amount and calories. Other unknown values can be left blank.
请填写所选库存的扣减数量。⇢Enter the amount to deduct from the selected stock.
扣减数量超过库存，请修改。⇢The deduction exceeds stock. Please adjust it.
库存已变化，请重新核对。⇢Inventory changed. Please review it again.
每日目标已保存，不跨日扣减。⇢Daily goals saved. Excess is not carried into the next day.
这一天已有体重记录，更新为本次填写的数值吗？⇢A weight is already logged for this date. Replace it?
请选择完成的动作，并填写实际次数或秒数。⇢Select completed exercises and enter actual repetitions or seconds.
请先选择食谱。⇢Select a recipe first.
AI 地址须为 HTTPS 或本机 HTTP，且不能包含账号密码。⇢Use HTTPS or local HTTP for the AI URL, without credentials.
AI 接口设置仅在本次打开期间有效。⇢AI endpoint settings apply to this session only.
导入将替换当前个人营养和健康记录。继续吗？⇢Importing replaces personal nutrition and health records. Continue?
无法导入，请选择有效的个人备份。⇢Import failed. Choose a valid personal backup.
个人记录保存失败，请导出备份。⇢Could not save personal records. Export a backup.
本周完成⇢Sessions this week
自设目标⇢Your goal
今日⇢Today
本周⇢This week
上周⇢Last week
当周⇢Week of
建议⇢Suggested
可按舒适程度调整。⇢Adjust to comfort.
实际⇢Actual
分钟⇢minutes
秒⇢seconds
次⇢reps
冷藏⇢Refrigerated
冷冻⇢Frozen
层⇢shelves
常备⇢Always stocked
长期⇢Long-term
原价⇢Original price
报价⇢Rate date
汇率参考⇢Rate reference
置信度⇢Confidence
预计份数⇢Estimated servings
未填写⇢Not set
每份约⇢Per serving approx.
整道菜约⇢Whole dish approx.
每份⇢Per serving
估计值⇢Estimate
数据需核对⇢Review data
使用库存⇢Use stock
层级改名⇢Rename shelf
英文翻译⇢English translation
中文翻译⇢Chinese translation
请手动填写翻译⇢Enter a translation manually
可手动填写中文名称⇢Enter a Chinese name manually
英文名称 / 检索名称（可修改）⇢English name / search name (editable)
重新生成翻译⇢Regenerate translation
重新生成会覆盖手动修改的翻译。继续吗？⇢Regenerating replaces manual translations. Continue?
使用本地词典，未匹配的名称可手动填写，也可以留空。⇢Uses a local dictionary. Unmatched names can be entered manually or left blank.
例如 火锅牛肉卷⇢e.g. Hot Pot Beef Slices
内容翻译与手动修改⇢Content translations and editing
使用本地词典和常用短语。未匹配的内容可手动翻译，留空也能保存。⇢Uses a local dictionary and common phrases. Translate unmatched content manually or leave it blank to save.
冷藏⇢Chill
❄ 冷藏⇢❄ Chill
外置柜⇢Pantry
外置储物柜⇢Pantry
扣减⇢Deduct
编辑英文名称⇢Edit English name
英文名称⇢English name
只修改英文名称，价格、日期和数量保持不变。冰箱中仍存在的食材会同步名称。⇢Only the English name changes. Price, date and quantity stay the same. Items still in the fridge share the updated name.
菜谱名称⇢Recipe name
菜谱介绍⇢Recipe introduction
食材名称与用量⇢Ingredient and amount
其他说明⇢Additional notes
部分手动填写，其余暂按0⇢Partly entered manually; remaining values temporarily zero
保留手动值⇢Manual values retained
缺项暂按0⇢Missing values temporarily zero
部分食材暂按0计算，尚未匹配数据。⇢Some ingredients are temporarily counted as zero. No matching nutrition data found.
部分食材暂按0计算⇢Some ingredients are temporarily counted as zero
尚未匹配数据⇢No matching nutrition data found
尚未匹配数据。⇢No matching nutrition data found.
部分手动填写⇢Some nutrition values were entered manually
部分手动填写，其余暂按0⇢Some nutrition values were entered manually; remaining values are temporarily zero
置信度低⇢Low confidence
英文菜谱版本⇢English recipe version
英文标题⇢English title
英文材料（每行一样）⇢English ingredients (one per line)
英文步骤（每行一步）⇢English instructions (one step per line)
编辑饮食记录⇢Edit food log
食用数量⇢Amount eaten
份量单位⇢Portion unit
比例⇢Ratio
同单位且原数量已知时，调整数量会按比例更新营养值，也可以直接修改下方数值。⇢When the original amount is known and the unit stays the same, changing the amount scales the nutrition values. You can also edit the values below.
历史饮食记录⇢Past food logs
早餐⇢Breakfast
午餐⇢Lunch
晚餐⇢Dinner
部分食材未分类。⇢Some ingredients have not been categorized.
部分食材尚未匹配或分类，合计可能偏低。⇢Some ingredients are unmatched or uncategorized. Totals may be low.
填写份数和完整数据后显示每份营养。⇢Enter servings and complete the data to see nutrition per serving.
（数据不完整）⇢ (incomplete data)
高⇢High
低⇢Low
`.trim().split("\n")){
  const i=line.indexOf("⇢");if(i>=0)uiDictionary.set(line.slice(0,i),line.slice(i+1));
}
